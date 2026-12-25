import {activeSessions,type RecordData as R} from './training.ts';
import {completedLessonEvidence} from './training-dispatch.ts';

// This is an internal review ledger. No transport or successful delivery state is enabled.
export function reviewInstruction(request:R,old:R|undefined,records:R[],actor:string,now:string){
 const lesson=records.find(x=>x.id===request.sourceId&&x.kind==='training-assignments'&&x.status==='Completed');
 if(!lesson||!lesson.completedAt||!lesson.campusId||lesson.campusId!==request.campusId||
    request.id!=='instruction:'+lesson.id||old&&old.sourceId!==lesson.id)return null;
 const allowed:Record<string,string[]>={New:['Pending'],Pending:['Validated','Failed'],Validated:['Approved','Failed'],Failed:['Pending'],Approved:['Failed']};
 if(!allowed[old?.status||'New']?.includes(request.status))return null;
 const evidence=completedLessonEvidence(lesson,records);
 const problem=typeof request.problem==='string'?request.problem.trim():'';
 if(request.status==='Failed'&&(!problem||problem.length>300))return null;
 if(['Validated','Approved'].includes(request.status)&&(!evidence?.id||!lesson.studentId))return null;
 if(request.status==='Approved'&&(old?.sessionId!==evidence?.id||old?.hours!==evidence?.hours||
  old?.attendance!==evidence?.attendance))return null;
 if(request.status==='Validated'&&records.some(x=>x.kind==='instructional-outbox'&&x.id!==request.id&&
    x.studentId===lesson.studentId&&x.sessionId===evidence?.id&&['Validated','Approved'].includes(x.status)))return null;
 // Rebuild from trusted source fields so callers cannot inject receipts or approvals.
 return {kind:'instructional-outbox',id:request.id,revision:request.revision,name:'Instructional review',
  sourceId:lesson.id,studentId:lesson.studentId,campusId:lesson.campusId,date:lesson.date,status:request.status,
  sessionId:evidence?.id,hours:evidence?.hours,attendance:evidence?.attendance,
  retries:(old?.retries||0)+(old?.status==='Failed'?1:0),problem:request.status==='Failed'?problem:'',
  reviewedAt:now,reviewedBy:actor};
}

// Include unscheduled instruction as well as every segment of a multi-session lesson.
// A local decision covers only its exact session. Never infer an external receipt.
export function manualDay(records:R[],campusId:string,date:string){
 const campus=records.filter(r=>r.campusId===campusId);
 const reviews=campus.filter(r=>r.kind==='instructional-outbox'&&r.date===date);
 const rows=campus.filter(r=>r.kind==='students').flatMap(student=>
  activeSessions(student).filter((s:any)=>s.date===date).map((s:any)=>{
   const review=s.id&&reviews.find(r=>r.studentId===student.id&&r.sessionId===s.id);
   const present=['Present','Late','Left early'].includes(s.attendance);
   const hours=present&&Number.isFinite(Number(s.hours))?Number(s.hours):0;
   const driving=s.phase!=='Classroom'&&s.mode==='Student driving'&&s.studentOperatedVehicle===true;
   return {studentId:student.id,name:student.name,sessionId:s.id,instructor:s.instructor,phase:s.phase,
    attendance:s.attendance,mode:s.mode,hours,driving:driving?hours:0,observation:s.mode==='Observation'?hours:0,
    status:!review?'Needs comparison':review.hours!==s.hours||review.attendance!==s.attendance?'Evidence changed':review.status};
  }));
 const stale=reviews.filter(r=>r.sessionId&&!rows.some(x=>x.studentId===r.studentId&&x.sessionId===r.sessionId));
 return {rows,stale};
}

export function comparisonCSV(rows:ReturnType<typeof manualDay>['rows']){
 const columns=['name','instructor','phase','attendance','mode','hours','driving','observation','status'] as const;
 const cell=(value:unknown)=>{
  const text=String(value??'').replace(/[\r\n\t]/g,' ');
  return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
 };
 return [columns.join(','),...rows.map(row=>columns.map(k=>cell(row[k])).join(','))].join('\r\n');
}
