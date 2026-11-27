import {campusOf} from './enterprise.ts';
import {today,type RecordData as R} from './training.ts';

export const reportTypes=['Enrollment specialist','Lead instructor','Campus manager'] as const;
export const testingStatuses=['Scheduled','Completed','Cancelled','No-show'] as const;
export const testingTypes=['Mock skills test','CDL skills test','Skills retest'] as const;
export const trainingManeuvers=['Straight-line backing','Offset backing — left','Offset backing — right','90° alley dock'] as const;

export function reportFriday(date:string){
 const d=new Date(date+'T12:00:00Z');
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return '';
 d.setUTCDate(d.getUTCDate()+(5-d.getUTCDay()+7)%7);
 return d.toISOString().slice(0,10);
}
export function reportId(campusId:string,friday:string,type:string){
 return ['weekly',campusId,friday,reportTypes.indexOf(type as typeof reportTypes[number])].join(':');
}
export function reportAssignment(records:R[],campusId:string){
 return records.find(r=>r.kind==='weekly-report-setup'&&r.campusId===campusId);
}
export function activeCampusInstructor(r:R,campusId:string){
 return r.kind==='staff'&&r.status==='Active'&&r.accessRole==='Instructor'&&r.campusIds?.includes(campusId);
}
const validText=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const error=(message:string,status=400)=>({error:message,status});
export const campusWorkflowKinds=['test-readiness','test-bookings','weekly-reports','weekly-report-setup'];
export function campusWorkflowChange(record:R,old:R|undefined,records:R[],role:string,email:string,now:string){
 if(!campusWorkflowKinds.includes(record.kind))return null;
 if(old&&(old.kind!==record.kind||old.campusId!==record.campusId))return error('A saved record cannot change its type or campus.');
 if(!records.some(r=>r.kind==='campuses'&&r.id===record.campusId&&r.status==='Active'))return error('Choose an active campus.');
 if(record.kind==='weekly-report-setup'){
  if(!['Owner','Campus manager'].includes(role))return error('Only an owner or campus manager may assign the lead instructor.',403);
  const staff=records.find(r=>r.id===record.leadInstructorId);
  if(record.id!=='weekly-setup:'+record.campusId||record.status!=='Active'||!staff||!activeCampusInstructor(staff,record.campusId))return error('Choose an active instructor assigned to this campus.');
  return null;
 }
 if(record.kind==='weekly-reports'){
  const {reportType,friday}=record;
  if(!reportTypes.includes(reportType)||!friday||reportFriday(friday)!==friday||record.id!==reportId(record.campusId,friday,reportType)||record.status!=='Submitted')return error('Choose a valid campus, report type and Friday.');
  if(old){
   if(role!=='Owner')return error('Submitted reports may only receive owner feedback.',403);
   if(!validText(record.feedback,4000))return error('Enter owner feedback or a Monday action item.');
   for(const key of ['reportType','friday','results','concerns','actions','submittedBy','submittedAt']){
    if(record[key]!==old[key])return error('The original submitted report is part of the audit history.');
   }
   Object.assign(record,{feedbackBy:email,feedbackAt:now});
   return null;
  }
  const assignment=reportAssignment(records,record.campusId);
  const lead=records.find(r=>r.id===assignment?.leadInstructorId&&activeCampusInstructor(r,record.campusId));
  const authorized=reportType==='Lead instructor'?role==='Instructor'&&lead&&String(lead.email||'').toLowerCase()===email.toLowerCase():role===reportType||(role==='Owner'&&reportType==='Campus manager');
  if(!authorized)return error('This report must be submitted by the responsible staff member using their own login.',403);
  if(friday>reportFriday(today()))return error('Choose the current week or a past Friday.');
  if(!['results','concerns','actions'].every(k=>validText(record[k],4000)))return error('Complete results, concerns, and next steps before submitting.');
  if(['feedback','feedbackBy','feedbackAt'].some(k=>record[k]!=null))return error('Owner feedback can be added after submission.');
  Object.assign(record,{submittedAt:now,submittedBy:email});
  return null;
 }
 const student=records.find(r=>r.kind==='students'&&r.id===record.studentId);
 if(!student||campusOf(student,records)!==record.campusId||old&&old.studentId!==record.studentId)return error('Choose a student at this campus.');
 if(record.kind==='test-readiness'){
  if(record.id!=='test-ready:'+student.id||!['Ready','Needs review','Not ready'].includes(record.status)||!validText(record.notes,2000))return error('Record a readiness decision and its supporting notes.');
  Object.assign(record,{reviewedBy:email,reviewedAt:now});
  return null;
 }
 if(!testingStatuses.includes(record.status)||!testingTypes.includes(record.testType)||!reportFriday(record.date)||
  !/^([01]\d|2[0-3]):[0-5]\d$/.test(record.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(record.end)||record.start>=record.end||
  !validText(record.location,200)||!validText(record.examiner,150))return error('Enter the test type, date, start and end times, location, and examiner.');
 if(!old&&record.status!=='Scheduled')return error('New appointments must start as scheduled.');
 if(old&&old.status!=='Scheduled')return error('Closed appointments remain in history. Create a new appointment for a retest.');
 if(record.status==='Completed'&&record.date>today())return error('A future test cannot be marked completed.');
 if(record.status==='Scheduled'){
  if(record.testType!=='Mock skills test'&&!records.some(r=>r.kind==='test-readiness'&&r.studentId===student.id&&r.status==='Ready'))return error('Record the student as ready before scheduling an official skills test.');
  const overlap=records.some(r=>r.kind==='test-bookings'&&r.id!==record.id&&r.status==='Scheduled'&&r.date===record.date&&r.start<record.end&&record.start<r.end&&
   (r.studentId===record.studentId||r.examiner?.trim().toLowerCase()===record.examiner.trim().toLowerCase()));
  if(overlap)return error('This student or examiner already has an overlapping test appointment.',409);
 }
 return null;
}
