import {duration,type RecordData as R} from './training.ts';
import {fieldInterval,fieldZone,intersects} from './field-time.ts';
import {yardInstructor} from './yard-rotation.ts';
import {regularFieldStudent,returningStudent} from './returning-training.ts';
import {campusOf} from './enterprise.ts';
import {intervalIssues} from './historical-allocation.ts';
import {crewKind,crewStudentIssue,supplementalFieldWindows} from './field-crew.ts';
import {transferHold} from './school-transfers.ts';

export const roadGroupSource='Yard road group';
export function roadGroupEligible(s:R,records:R[],campusId:string,date:string){
 return s.kind==='students'&&campusOf(s,records)===campusId&&(!s.startDate||s.startDate<=date)&&
  (regularFieldStudent(s,records,date)||returningStudent(s,records,date)&&supplementalFieldWindows(s,records,campusId,date,'Road').length>0);
}
export function roadGroupSession(input:{id:string;groupId:string;date:string;start:string;end:string;driver:boolean;instructor:R;truck:R;notes:string}){
 return {id:input.id,source:roadGroupSource,roadGroupId:input.groupId,date:input.date,start:input.start,end:input.end,breakMinutes:0,hours:duration(input.start,input.end,0),phase:'Road',mode:input.driver?'Student driving':'Observation',studentOperatedVehicle:input.driver,attendance:'Present',skill:input.driver?'Road driving':'Road observation',instructor:input.instructor.name,employeeId:input.instructor.id,unitId:input.truck.id,notes:input.notes};
}
// Validates every submitted group against the persisted records and other rows in the atomic batch.
export function roadGroupIssue(batch:R[],current:R[],role:string,email:string,now:string){
 const groups=new Map<string,{student:R;session:any}[]>();
 for(const student of batch.filter(r=>r.kind==='students')){
  const prior=current.find(r=>r.id===student.id);
  if(student.sessions!=null&&!Array.isArray(student.sessions))return 'Invalid student training records.';
  for(const session of (student.sessions||[]).slice(prior?.sessions?.length||0)){
   if(session.roadGroupId===undefined&&session.source!==roadGroupSource)continue;
   if(!prior||prior.revision!==student.revision||typeof session.roadGroupId!=='string'||!session.roadGroupId||session.roadGroupId.length>100||session.source!==roadGroupSource||session.correctionOf)return 'Invalid road-group entry. Use Attendance corrections for previously saved hours.';
   const list=groups.get(session.roadGroupId)||[];list.push({student,session});groups.set(session.roadGroupId,list);
  }
 }
 if(groups.size&&(groups.size!==1||batch.some(r=>r.kind!=='students'||(r.sessions||[]).length!==(current.find(s=>s.id===r.id)?.sessions||[]).length+1)))return 'Save one road interval at a time, separately from other changes.';
 for(const [groupId,group] of groups){
  if(!['Owner','Regional admin','Campus manager','Instructor'].includes(role))return 'Instructional access is required.';
  if(current.some(s=>s.kind==='students'&&(s.sessions||[]).some((x:any)=>x.roadGroupId===groupId)))return 'This road group was already recorded. Refresh before retrying.';
  const {student:first,session:anchor}=group[0],campus=first.campusId;
  if(group.filter(({session})=>session.mode==='Student driving'&&session.studentOperatedVehicle===true).length!==1||new Set(group.map(({student})=>student.id)).size!==group.length)return 'Choose exactly one actual student driver and distinct observers for each interval.';
  const staff=current.find(r=>r.id===anchor.employeeId&&yardInstructor(r,campus)),truck=current.find(r=>r.kind==='fleet'&&r.id===anchor.unitId&&r.campusId===campus);
  if(!staff||!truck||role==='Instructor'&&String(staff.email||'').toLowerCase()!==email.toLowerCase())return 'Choose an authorized campus instructor and campus truck. Instructors can record only their own training.';
  const zone=fieldZone(current,campus),interval=fieldInterval(anchor.date,anchor.start,anchor.end,zone,now);
  if(!interval||!/^\d{2}:\d{2}$/.test(anchor.start)||!/^\d{2}:\d{2}$/.test(anchor.end))return 'Enter actual completed road time in campus local time (up to 12 hours).';
  if(batch.length!==group.length)return 'Only the students in this road interval may be changed.';
  const proposed=[...current.filter(r=>!batch.some(x=>x.id===r.id)),...batch];
  for(const {student,session} of group){
   const prior=current.find(x=>x.id===student.id)!;
   if(student.campusId!==campus||!roadGroupEligible(prior,current,campus,anchor.date)||transferHold(current,student.id,'Road',anchor.date))return 'A selected student is not eligible for road training at this campus and date.';
   const eligibility=crewStudentIssue(prior,current,campus,anchor.date,'Road',staff.id,truck.id);
   if(eligibility)return student.name+': '+eligibility;
   if(returningStudent(prior,current,anchor.date)&&!supplementalFieldWindows(prior,current,campus,anchor.date,'Road',staff.id,truck.id).some(x=>x.start<=anchor.start&&anchor.end<=x.end))return student.name+': actual interval must be within the confirmed supplemental road block.';
   if(current.some(x=>x.kind===crewKind&&x.campusId===campus&&x.date===anchor.date&&x.status==='Active'&&intersects(interval.startedAt,interval.endedAt,x.startedAt,now)&&((x.unitId===truck.id&&(x.phase!=='Road'||x.employeeId!==staff.id||!x.studentIds?.includes(student.id)))||(x.unitId!==truck.id&&(x.employeeId===staff.id||x.studentIds?.includes(student.id)&&intersects(interval.startedAt,interval.endedAt,x.studentJoinedAt?.[student.id]||x.startedAt,now))))))return student.name+': conflicts with an active truck assignment.';
   if(['date','start','end','employeeId','unitId'].some(k=>session[k]!==anchor[k])||session.phase!=='Road'||session.attendance!=='Present'||session.instructor!==staff.name||!['Student driving','Observation'].includes(session.mode)||session.studentOperatedVehicle!==(session.mode==='Student driving')||session.breakMinutes!==0||session.hours!==duration(anchor.start,anchor.end,0)||session.nightDrivingHours||session.watchId||session.historicalAllocation||typeof session.notes!=='string'||!session.notes.trim()||session.notes.length>1000)return 'Road group entries require the same actual interval, truck and instructor, with separate driving and observation.';
   const issues=intervalIssues(student,session,proposed,group.map(x=>x.student.id));
   if(issues.length)return student.name+': '+issues.join(', ')+'. Review existing attendance and reservations.';
   if(current.some(x=>x.kind==='yard-turns'&&x.campusId===campus&&['Completed','In progress'].includes(x.status)&&intersects(interval.startedAt,interval.endedAt,x.startedAt,x.status==='In progress'?now:x.endedAt)&&(x.studentId===student.id||session.studentOperatedVehicle&&x.mode!=='Observing'&&(x.unitId===truck.id||x.employeeId===staff.id))))return student.name+': overlaps a yard turn for the student, instructor or truck.';
  }
 }
 return null;
}

// Block duplicate or conflicting Digital Log evidence even if it hasn't been posted to student sessions yet.
export function roadGroupWatchIssue(batch:R[],current:R[],watches:any[],now:string){
 const entries=batch.flatMap(s=>(s.sessions||[]).slice(current.find(r=>r.id===s.id)?.sessions?.length||0).filter((x:any)=>x.source===roadGroupSource).map((session:any)=>({student:s,session})));
 for(const {student,session} of entries){
  const interval=fieldInterval(session.date,session.start,session.end,fieldZone(current,student.campusId),now);
  if(!interval)continue;
  for(const watch of watches){
   if(watch.state==='Excluded'||watch.campus!==student.campusId||watch.day!==session.date||!(watch.student===student.id||session.studentOperatedVehicle&&(watch.unit===session.unitId||watch.employee===session.employeeId)))continue;
   let events:any[];try{events=typeof watch.events==='string'?JSON.parse(watch.events):watch.events;}catch{return 'An existing Digital Log requires review before recording this interval.';}
   if(!Array.isArray(events)||!events[0]?.at)return 'An existing Digital Log requires review before recording this interval.';
   const end=events.find(x=>x.op==='finish')?.at||now;
   if(intersects(interval.startedAt,interval.endedAt,events[0].at,end))return 'This interval overlaps existing Digital Log evidence. Finish or reconcile that log instead of counting the same time twice.';
  }
 }
 return null;
}

/** Confirm the atomic server read-back, not merely a 200 response. */
export function roadSaveConfirmed(expected:{studentId:string;sessionId:string}[],groupId:string,data:any){
 const receipt=data?.roadReceipt;
 return data?.ok===true&&receipt?.groupId===groupId&&Array.isArray(receipt.entries)&&receipt.entries.length===expected.length&&expected.every(e=>
  receipt.entries.some((r:any)=>r.studentId===e.studentId&&r.sessionId===e.sessionId)&&data.records?.some((s:any)=>s.id===e.studentId&&s.kind==='students'&&s.sessions?.some((x:any)=>x.id===e.sessionId&&x.roadGroupId===groupId)));
}
