import {returningStudent,regularFieldStudent} from './returning-training.ts';
import {studentLifecycle} from './student-lifecycle.ts';
import {latestEvidence} from './student-documents.ts';
import {fullDayWindows,studentGroupWindows} from './group-plan.ts';
import {transferHold} from './school-transfers.ts';
import {activeSessions,type RecordData as R} from './training.ts';
import {instructorCredentialWarnings,staffCredentialStatus} from './staff-credentials.ts';
import {unavailableForLesson} from './staff-availability.ts';
const validDate=(value:any)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
const validTime=(value:any)=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const statuses=['Planned','Confirmed','Completed','Cancelled'];
const phases=['Classroom','Yard','Road'];
export function sharedTrainingBlock(a:R,b:R){
 return a.kind==='training-assignments'&&b.kind==='training-assignments'&&typeof a.trainingGroupId==='string'&&a.trainingGroupId===b.trainingGroupId&&
 ['campusId','date','start','end','phase','employeeId','unitId','supplemental'].every(k=>a[k]===b[k])&&a.studentId!==b.studentId;
}
export function groupedStudentDraftProblem(s:R,all:R[],date:string){
 const life=studentLifecycle(s,all);
 if(life.paused||life.operationalStatus==='Review required'||s.startDate&&s.startDate>date)return 'Student is on hold, inactive, under review or not yet enrolled.';
 const returning=returningStudent(s,all,date);
 if(returning&&s.supplementalTrainingEligible===false)return 'Supplemental training eligibility is not approved.';
 if(!returning&&!regularFieldStudent(s,all,date))return 'Student is not in a field training stage.';
 return null;
}
export function groupedStudentProblem(s:R,all:R[],date:string){
 const draftIssue=groupedStudentDraftProblem(s,all,date);if(draftIssue)return draftIssue;
 const life=studentLifecycle(s,all),returning=returningStudent(s,all,date);
 if(!latestEvidence(s,'Commercial learner permit')?.verified&&!(returning&&life.issued&&latestEvidence(s,'Driver license')?.verified))return 'Verify the learner permit or issued CDL before scheduling field training.';
 if(!latestEvidence(s,'Medical qualification evidence')?.verified)return 'Verify medical qualification before scheduling field training.';
 return null;
}
export function fieldBlockSlots(all:R[],campusId:string,date:string){
 const windows=fullDayWindows(all,campusId,date);
 return ['07:00','09:00','10:00','12:00','13:00','14:00'].map(start=>({start,end:String(Number(start.slice(0,2))+2).padStart(2,'0')+':00'})).filter(slot=>windows.some(([a,b])=>slot.start>=a&&slot.end<=b));
}
export function validateTrainingDispatch(r:R){
 if(r.kind==='training-assignments'){
  if(r.trainingGroupId!==undefined&&(typeof r.trainingGroupId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.trainingGroupId)||!['Yard','Road'].includes(r.phase)||typeof r.supplemental!=='boolean'))return 'Invalid shared field-training block.';
  if(!statuses.includes(r.status))return 'Select Planned, Confirmed, Completed or Cancelled.';
  if(r.replacesId!=null&&(typeof r.replacesId!=='string'||!r.replacesId))return 'A replacement lesson must link to an original cancelled lesson.';
  if(!validDate(r.date)||!validTime(r.start)||!validTime(r.end)||r.start>=r.end)return 'Use a valid date and start/end time on the same day.';
  if(!phases.includes(r.phase))return 'Select classroom, yard or road.';
  if(!r.campusId||!r.studentId||!r.employeeId)return 'Select a campus, student and instructor.';
  if(r.phase!=='Classroom'&&!r.unitId)return 'Yard or road training needs a specific training vehicle.';
  if(typeof r.lessonObjective!=='string'||r.lessonObjective.trim().length<4||r.lessonObjective.length>500)return 'Enter a clear lesson goal (4 to 500 characters).';
  if(r.routeName!=null&&(typeof r.routeName!=='string'||r.routeName.length>300))return 'Route or practice area is too long.';
  if(r.notes!=null&&(typeof r.notes!=='string'||r.notes.length>3000))return 'Keep plan notes under 3,000 characters.';
  return null;
 }
 if(r.kind==='vehicle-checks'){
  if(!['Passed','Defect reported','Cleared'].includes(r.status))return 'Choose a valid truck check result.';
  if(!r.campusId||!r.unitId||!validDate(r.date))return 'Choose a campus, vehicle and valid check date.';
  if(r.status==='Defect reported'&&(!r.notes?.trim()||r.notes.trim().length<8))return 'Describe the defect and training safety concern.';
  if(r.status==='Passed'&&(!r.notes?.trim()||r.notes.trim().length<10))return 'Describe which approved truck check was completed. Do not claim a government inspection was passed.';
  if(r.status==='Cleared'&&(!r.defectId||!r.notes?.trim()||r.notes.trim().length<8))return 'Identify the original defect and document the repairs and approval.';
  if(r.notes!=null&&(typeof r.notes!=='string'||r.notes.length>3000))return 'Keep safety notes under 3,000 characters.';
 }
 return null;
}
export function unresolvedVehicleDefects(all:R[],unitId:string):R[]{
 const cleared=new Set(all.filter(x=>x.kind==='vehicle-checks'&&x.status==='Cleared'&&x.defectId).map(x=>x.defectId));
 return all.filter(x=>x.kind==='vehicle-checks'&&x.unitId===unitId&&x.status==='Defect reported'&&!cleared.has(x.id));
}
export function dispatchOverlap(r:R,all:R[]){
 if(r.status==='Cancelled')return null;
 return all.find(x=>['training-assignments','schedules','test-bookings'].includes(x.kind)&&x.id!==r.id&&['Planned','Confirmed','Completed','Scheduled'].includes(x.status)&&!sharedTrainingBlock(r,x)&&x.date===r.date&&r.start<x.end&&r.end>x.start&&(
  (!!r.employeeId&&x.employeeId===r.employeeId)|| (!!r.studentId&&x.studentId===r.studentId)||
  (!!r.unitId&&x.unitId===r.unitId)
 ))||null;
}
export function completedLessonEvidence(assignment:R,records:R[]){
 const student=records.find(s=>s.kind==='students'&&s.id===assignment.studentId);
 const instructor=records.find(s=>s.kind==='staff'&&s.id===assignment.employeeId);
 if(!student||!instructor)return null;
 const match=String(instructor.name||'').trim().toLowerCase();
 return activeSessions(student).find(entry=>
  entry.date===assignment.date&&entry.phase===assignment.phase&&
  ['Present','Late','Left early'].includes(entry.attendance)&&Number(entry.hours)>0&&
  String(entry.instructor||'').trim().toLowerCase()===match&&
  (!entry.start||!entry.end||entry.start<assignment.end&&entry.end>assignment.start)
 )||null;
}
export function sameDayVehicleCheck(r:R,all:R[]){
 return all.find(x=>x.kind==='vehicle-checks'&&x.unitId===r.unitId&&x.campusId===r.campusId&&x.status==='Passed'&&x.date===r.date)||null;
}
export function dispatchRecordProblem(r:R,all:R[],role:string,date:string){
 if(r.kind==='vehicle-checks'){
  const vehicle=all.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===r.campusId);
  if(!vehicle)return {status:400,error:'Select a training vehicle assigned to this campus.'};
  if(r.status==='Cleared'){
   if(!['Owner','Campus manager'].includes(role))return {status:403,error:'Only campus management can sign off a repaired vehicle.'};
   const source=all.find(x=>x.kind==='vehicle-checks'&&x.id===r.defectId&&x.status==='Defect reported'&&x.unitId===r.unitId&&x.campusId===r.campusId);
   if(!source||source.id===r.id||!unresolvedVehicleDefects(all,r.unitId).some(x=>x.id===source.id))return {status:400,error:'Select an unresolved defect on this specific vehicle.'};
   if(r.date<source.date)return {status:400,error:'Repair sign-off cannot predate the original defect.'};
  }
  return null;
 }
 if(r.kind!=='training-assignments')return null;
 if(r.status==='Cancelled')return null; // Always let authorized managers take an existing lesson off the schedule, including after an instructor leaves.
 const transferIssue=transferHold(all,r.studentId,r.phase,r.date);if(transferIssue)return {status:409,error:transferIssue};
 const student=all.find(x=>x.kind==='students'&&x.id===r.studentId);
 const instructor=all.find(x=>x.kind==='staff'&&x.id===r.employeeId);
 if(!student||student.campusId!==r.campusId||student.status==='Withdrawn'||(returningStudent(student,all,r.date)&&r.supplemental!==true))return {status:400,error:'Choose an active student from this campus.'};
 if(r.trainingGroupId){
  if(all.some(x=>x.kind==='closures'&&x.campusId===r.campusId&&x.status==='Confirmed'&&x.startDate<=r.date&&r.date<=x.endDate))return {status:409,error:'Campus closed.'};
  const peers=all.filter(x=>x.kind==='training-assignments'&&x.id!==r.id&&x.trainingGroupId===r.trainingGroupId&&x.status!=='Cancelled');
  if(peers.some(x=>!sharedTrainingBlock(r,x)))return {status:409,error:'All students in a shared block must have distinct identities and the same campus, time, instructor, truck, training phase and supplemental designation.'};
  if(peers.length+1>(r.supplemental?2:4))return {status:409,error:'Shared block exceeds its scheduling capacity.'};
  if(r.status!=='Completed'){
   const issue=r.status==='Planned'?groupedStudentDraftProblem(student,all,r.date):groupedStudentProblem(student,all,r.date);if(issue)return {status:409,error:issue};
   if(r.date<date)return {status:409,error:'Past training cannot be newly scheduled or published.'};
   if(r.supplemental&&studentGroupWindows(student,all,r.date).some(w=>w.date===r.date&&w.start<r.end&&w.end>r.start&&(w.label==='Full-day group'||w.start!==r.start||w.end!==r.end)))return {status:409,error:'Student overlaps an existing published group window.'};
   if(r.supplemental!==returningStudent(student,all,r.date))return {status:409,error:'Keep returning graduates and regular students in separate training groups.'};
   if(!fieldBlockSlots(all,r.campusId,r.date).some(x=>x.start===r.start&&x.end===r.end))return {status:409,error:'Choose a two-hour training block outside the campus lunch break.'};
  }
 }
 if(!r.trainingGroupId&&r.supplemental===true&&!['07:00-09:00','09:00-11:00','12:00-14:00','14:00-16:00'].includes(r.start+'-'+r.end)&&all.some(x=>x.id===r.campusId&&/greensboro/i.test(x.name)))return {status:400,error:'Select a two-hour Greensboro return block outside lunch.'};
 if(!instructor||instructor.status!=='Active'||!instructor.campusIds?.includes(r.campusId)||!['Instructor','Campus manager'].includes(instructor.accessRole))return {status:400,error:'Choose an active, campus-assigned instructor.'};
 if(r.trainingGroupId&&r.status!=='Completed'&&!all.some(x=>x.kind==='staff-credentials'&&x.staffId===instructor.id&&x.campusId===r.campusId&&x.credentialType==='Instructor license'&&staffCredentialStatus(x,r.date)==='Source reviewed'))return {status:409,error:'Verify this instructor’s license in Staff Credentials before scheduling a shared field block.'};
 if(r.status!=='Cancelled'&&unavailableForLesson(all,instructor.id,r.date,r.start,r.end))return {status:409,error:'The instructor has approved unavailable time overlapping this lesson. Choose another instructor or time, or ask management to restore availability.'};
 if(instructor.expiry&&instructor.expiry<r.date)return {status:409,error:'Instructor credential expiration needs review before training is scheduled.'};
 const adverse=instructorCredentialWarnings(all,instructor.id,r.campusId,r.date);if(adverse.length&&r.status!=='Cancelled')return {status:409,error:'A recorded instructor qualification needs review before training: '+adverse.map(c=>c.name+' ('+c.state+')').join(', ')};
 if(r.unitId){
  const unit=all.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===r.campusId);
  if(!unit)return {status:400,error:'Training vehicle is not assigned to this campus.'};
  if(unit.status!=='Ready'&&r.status!=='Cancelled')return {status:409,error:'Training vehicle is not marked ready.'};
  if(r.status!=='Cancelled'&&unresolvedVehicleDefects(all,r.unitId).some(x=>x.date<=r.date))return {status:409,error:'Training vehicle has an unresolved safety defect. Campus management must record a repair clearance before scheduling.'};
 }
 if(r.status!=='Cancelled'&&r.date<date&&r.status==='Planned')return {status:400,error:'Past training must be documented from actual attendance, not newly planned.'};
 if(r.status==='Completed'){
  if(r.date>date)return {status:400,error:'A future lesson cannot be marked complete.'};
  if(!completedLessonEvidence(r,all))return {status:409,error:'First record actual training attendance for this student, date, phase and assigned instructor. A planned lesson is not a driving-hours record.'};
  if(r.unitId&&!sameDayVehicleCheck(r,all))return {status:409,error:'Before completing a yard or road lesson, record the school truck check for that same day. This is not a DOT or DMV inspection.'};
 }
  const conflict=dispatchOverlap(r,all);
 if(conflict)return {status:409,error:'Another training lesson overlaps for this instructor, student or vehicle: '+conflict.name};
 return null;
}
export function scheduleForStudent(studentId:string,all:R[]){return all.filter(x=>x.kind==='training-assignments'&&x.studentId===studentId&&x.status!=='Cancelled').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));}
