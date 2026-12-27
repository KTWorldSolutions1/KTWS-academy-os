import {studentLifecycle} from './student-lifecycle.ts';
import {decisionFor} from './management.ts';
import {type RecordData as R,theoryState,activeSessions} from './training.ts';
import {historicalFacts} from './historical-theory.ts';
import {graduationReadiness} from './enterprise.ts';
/** Recognition never changes enrollment, instructional status, hours or certification. */
export const ceremonyKind='ceremony-recognition';
export function ceremonyFor(student:R,records:R[]){
 return records.find(r=>r.kind===ceremonyKind&&r.status==='Recognized'&&r.campusId===student.campusId&&r.studentIds?.includes(student.id));
}
export function ceremonyReview(student:R,ceremonyDate:string){
 const flags:string[]=[];
 if(/withdrawn|inactive|absent|dismissed/i.test(student.status||''))flags.push('Enrollment status requires management review');
 const latest=activeSessions(student).filter((s:any)=>['Present','Late','Left early'].includes(s.attendance)).map((s:any)=>s.date).sort().at(-1);
 if(!latest||latest<new Date(Date.parse(ceremonyDate+'T12:00:00Z')-14*86400000).toISOString().slice(0,10))flags.push('No recent attendance evidence; management review required');
 return flags;
}
export function lifecycleSummary(student:R,records:R[]){
 const recognition=ceremonyFor(student,records),gaps=graduationReadiness(student,records).gaps;
 const tpr=records.filter(r=>r.kind==='tpr'&&r.studentId===student.id);
 const post=recognition?activeSessions(student).filter((s:any)=>s.date>recognition.ceremonyDate):[];
 return {
  ceremony:recognition?'Graduated — cohort recognition':'Not recorded',
  ceremonyDate:recognition?.ceremonyDate,
  ceremonyAttendance:'Not recorded',
  course:studentLifecycle(student,records).school|| (historicalFacts(student,records).some(r=>r.category==='School graduation certificate')?'School graduation certificate verified':student.status==='Graduated'?'Recorded complete — review evidence':'Completion not recorded'),
  remaining:gaps,
  theory:theoryState(student).signed?'Completion review recorded':'Completion review pending',
  btw:'Review range and road proficiency and certification evidence',
  tpr:tpr.length?tpr.map(r=>r.status).join(', '):'Submission not recorded',
  testing:student.testResult||(historicalFacts(student,records).some(r=>r.category==='DMV exam passed')?'Pass evidence verified':'Not recorded'),
  cdl:historicalFacts(student,records).some(r=>r.category==='CDL issued')?'Issuance evidence verified':'Issuance not verified',
  postTraining:post.length?post.length+' additional training entries':'Available for additional training scheduling',
  flags:recognition?.reviews?.[student.id]||[]
 };
}
/** Display recognition everywhere without replacing the operational training status. */
export function studentDisplayStatus(student:R,records:R[]){
 const life=studentLifecycle(student,records);
 if(life.paused||life.graduated&&life.issued)return life.label;
 const graduation=student.kind==='students'&&decisionFor(records,student,'School graduation');
 if(graduation)return graduation.next==='Graduated'?'Graduated — administrative':'Graduation reopened for correction';
 if(student.kind==='students'&&historicalFacts(student,records).some(x=>x.category==='School graduation certificate'))return 'Graduated — certificate verified';
 return student.kind==='students'&&ceremonyFor(student,records)?'Graduated — ceremony recognized':student.status;
}
export function matchesStudentStatus(student:R,status:string,records:R[]){
 if(status==='Graduated'&&decisionFor(records,student,'School graduation'))return decisionFor(records,student,'School graduation')?.next==='Graduated';
 return status==='All'||student.status===status||(student.kind==='students'&&status==='Graduated'&&(!!ceremonyFor(student,records)||historicalFacts(student,records).some(x=>x.category==='School graduation certificate')));
}
