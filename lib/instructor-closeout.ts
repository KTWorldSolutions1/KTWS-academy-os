import {attendanceTotals} from './attendance.ts';
import {campusOf} from './enterprise.ts';
import type {RecordData as R} from './training.ts';
import {activeSessions} from './training.ts';
import {completedLessonEvidence,unresolvedVehicleDefects} from './training-dispatch.ts';

export type CloseoutCheck={id:string;title:string;detail:string;kind:'attention'|'recorded'|'info';studentId?:string;lessonId?:string;page:'courses'|'dispatch'|'fleet'};
export type CloseoutSummary={day:string;campusId:string;planned:number;withTrainingEvidence:number;withoutTrainingEvidence:number;recordedStudents:number;vehicleHolds:number;checks:CloseoutCheck[];notice:string};

/** Read-only end-of-day worklist. No attendance, skill or credited hour is
 * created from scheduled lessons, and absence is never inferred. */
export function instructorDailyCloseout(records:R[],campusId:string,day:string,employeeId?:string):CloseoutSummary{
 const inCampus=(r:R)=>r.campusId===campusId;
 const schoolStudents=records.filter(r=>r.kind==='students'&&inCampus(r));
 const plans=records.filter(r=>r.kind==='training-assignments'&&inCampus(r)&&r.date===day&&r.status!=='Cancelled'&&(!employeeId||r.employeeId===employeeId));
 const instructor=employeeId?records.find(r=>r.kind==='staff'&&r.id===employeeId):null;
 const instructorName=String(instructor?.name||'').trim().toLowerCase();
 const checks:CloseoutCheck[]=[];
 const plannedIds=new Set(plans.map(p=>p.studentId));
 let withTrainingEvidence=0;
 for(const lesson of plans){
  const student=schoolStudents.find(s=>s.id===lesson.studentId);
  if(!student){
   checks.push({id:'student-missing-'+lesson.id,title:'Review unlinked lesson',detail:'Scheduled student is not in the selected campus. Ask a manager to review the assignment.',kind:'attention',lessonId:lesson.id,page:'dispatch'});
   continue;
  }
  const attested=completedLessonEvidence(lesson,records);
  if(attested){
   withTrainingEvidence++;
   checks.push({id:'lesson-recorded-'+lesson.id,title:student.name+' · '+lesson.phase,detail:'A matching instructor-recorded training entry exists. Independently review hour and skills evidence.',kind:'recorded',lessonId:lesson.id,studentId:student.id,page:'courses'});
  }else {
   checks.push({id:'lesson-unreviewed-'+lesson.id,title:'Check '+student.name+' · '+lesson.phase,detail:lesson.start+'–'+lesson.end+' scheduled. No matching actual instructor training entry is recorded; this does not mean absent.',kind:'attention',lessonId:lesson.id,studentId:student.id,page:'courses'});
  }
 }
 const recorded=schoolStudents.filter(s=>activeSessions(s).some(x=>x.date===day&&['Present','Late','Left early','Absent','Excused'].includes(x.attendance)&&(!employeeId||String(x.instructor||'').trim().toLowerCase()===instructorName)));
 for(const student of recorded.filter(s=>!plannedIds.has(s.id))){
  checks.push({id:'unplanned-entry-'+student.id,title:student.name+' · attendance recorded',detail:'A dated training/attendance entry exists without a matching scheduled lesson in this view. Review schedule and evidence; do not delete recorded history.',kind:'info',studentId:student.id,page:'courses'});
 }
 const units=records.filter(r=>r.kind==='fleet'&&inCampus(r));
 const holds=units.flatMap(u=>unresolvedVehicleDefects(records,u.id).map(defect=>({unit:u,defect})));
 for(const {unit,defect} of holds){
  checks.push({id:'hold-'+defect.id,title:unit.name+' · safety hold',detail:'Reported '+defect.date+'. Manager repair verification is needed before future training using this vehicle.',kind:'attention',page:'fleet'});
 }
 const order={attention:0,info:1,recorded:2};
 checks.sort((a,b)=>order[a.kind]-order[b.kind]||a.title.localeCompare(b.title));
 return {day,campusId,planned:plans.length,withTrainingEvidence,withoutTrainingEvidence:plans.length-withTrainingEvidence,recordedStudents:recorded.length,vehicleHolds:holds.length,checks,notice:'This is a read-only worklist. A missing entry is not an absence. A planned lesson is not completed ELDT training or FMCSA TPR evidence.'};
}

// Daily evidence is a read-only view of the existing source records. Operational
// yard minutes and current road assignments are never added to credited hours.
export function dailyStudentEvidence(records:R[],campusId:string,day:string,employeeId?:string){
 const name=(id:string)=>records.find(x=>x.id===id)?.name||'';
 const instructorNames=records.filter(r=>r.kind==='staff'&&r.id===employeeId).map(r=>String(r.name).trim().toLowerCase());
 const instructorMatches=(r:any)=>!employeeId||(r.employeeId?r.employeeId===employeeId:instructorNames.includes(String(r.instructor||'').trim().toLowerCase()));
 const inCampus=(r:R)=>r.campusId===campusId&&r.date===day;
 const turns=records.filter(r=>r.kind==='yard-turns'&&inCampus(r)&&r.status!=='Cancelled'&&instructorMatches(r));
 const crews=records.filter(r=>r.kind==='field-crews'&&inCampus(r)&&instructorMatches(r));
 const plans=records.filter(r=>r.kind==='training-assignments'&&inCampus(r)&&r.status!=='Cancelled'&&instructorMatches(r));
 const students=records.filter(s=>s.kind==='students'&&campusOf(s,records)===campusId).map(student=>{
  const sessions=activeSessions(student).filter((x:any)=>x.date===day&&instructorMatches(x));
  const yard=turns.filter(x=>x.studentId===student.id);
  const evaluations=(student.evaluations||[]).filter((x:any)=>x.date===day&&instructorMatches(x));
  const assignments=crews.filter(x=>x.studentIds?.includes(student.id));
  const planned=plans.filter(x=>x.studentId===student.id);
  const duty=records.find(x=>x.kind==='student-duty-days'&&inCampus(x)&&x.studentId===student.id&&x.status==='Present'&&instructorMatches(x));
  const totals=attendanceTotals({...student,sessions});
  const minutes=(mode:string)=>Math.round(yard.filter(x=>x.status==='Completed'&&x.mode===mode).reduce((n,x)=>n+Number(x.minutes||0),0)*100)/100;
  return {student,sessions,yard,evaluations,assignments,planned,duty,totals,yardDriving:minutes('Driving'),yardObservation:minutes('Observing'),preTrip:minutes('Pre-trip')};
 }).filter(x=>x.sessions.length||x.yard.length||x.evaluations.length||x.assignments.length||x.planned.length||x.duty).sort((a,b)=>a.student.name.localeCompare(b.student.name));
 const handoffs=records.filter(r=>r.kind==='yard-handoffs'&&inCampus(r)&&r.status==='Submitted'&&instructorMatches(r));
 return {students,handoffs,name};
}
