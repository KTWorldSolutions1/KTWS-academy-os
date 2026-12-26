import type {RecordData as R} from './training.ts';
import {PAYMENT_ROLES} from './student-payments.ts';
import {moduleAllowed} from './roles.ts';
import {validCalendarDay} from './group-plan.ts';
import {enterpriseRecordAllowed} from './academy-enterprise.ts';

// Input is the signed-in user's projected record set. Never query another campus.
export function myDay(rows:R[],campus:string,employee:string,role:string,date:string){
 if(!campus||!employee||!validCalendarDay(date))return [];
 return rows.flatMap(r=>{
  if(r.campusId!==campus||r.assignedTo!==employee||['Complete','Completed','Cancelled','Closed'].includes(r.status))return [];
  const page=r.kind==='tasks'?'tasks':r.kind==='appointments'?'calendar':r.kind==='enterprise-work'?'enterprise':'';
  if(!page||!(page==='enterprise'?enterpriseRecordAllowed(role,r):moduleAllowed(role,page)))return [];
  const day=page==='calendar'?r.date:r.due;
  if(day&&(!validCalendarDay(day)||day>date))return [];
  return [{page,key:page==='enterprise'?r.section:r.id,id:r.id,title:r.name,day:day||'',priority:r.priority||'',status:r.status}];
 }).sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999')||Number(b.priority==='High')-Number(a.priority==='High'));
}

const sources:Record<string,[string,string]>={
 'test-bookings':['testing-scheduler','Test booking'],messages:['student-communications','Student communication'],
 leads:['leads','Inquiry'],enrollments:['classes','Enrollment'],appointments:['calendar','Appointment'],
 sponsorships:['sponsorships','Sponsorship'],'funding-invoices':['funding-invoices','Funding invoice'],
 'employment-offers':['employment-offers','Employment offer'],tpr:['tpr','TPR']
};
export function journey(student:R,rows:R[],campus:string,role:string,payments:any[]=[]){
 const events:{day:string,label:string}[]=[];
 if(!campus||student.campusId!==campus||student.kind!=='students'||!moduleAllowed(role,'students'))return events;
 function add(value:unknown,label:string){
  const day=typeof value==='string'?value.split('T')[0]:'';
  if(validCalendarDay(day))events.push({day,label});
 }
 add(student.startDate,'Enrollment start');
 if(student.status==='Graduated')add(student.graduationDate,'Recorded graduation');
 if(PAYMENT_ROLES.includes(role as any)&&moduleAllowed(role,'student-payments')){
  for(const payment of payments){
   add(payment.created,'Payment record · current status '+payment.status);
   add(payment.verifiedAt,'Payment verification recorded');
   add(payment.reversedAt,'Payment reversal recorded');
  }
 }
 if(moduleAllowed(role,'courses')&&Array.isArray(student.sessions))
  for(const x of student.sessions)if(x)add(x.date,[x.phase,x.attendance,x.correctionOf?'Correction':''].filter(Boolean).join(' · '));
 if(moduleAllowed(role,'document-center')&&Array.isArray(student.documents))
  for(const x of student.documents)if(x?.key)add(x.uploadedAt,'Document submitted · '+x.category);
 for(const r of rows){
  if(r.campusId!==campus||(r.kind==='appointments'?r.personId:r.studentId)!==student.id||!Object.hasOwn(sources,r.kind))continue;
  const [page,label]=sources[r.kind];
  if(!moduleAllowed(role,page)||r.kind==='leads'&&student.sourceLead!==r.id)continue;
  add(r.date||r.createdAt,label+(r.status?' · current status '+r.status:''));
 }
 return events.sort((a,b)=>b.day.localeCompare(a.day));
}

export function recoveryQueue(rows:R[],campus:string,role:string,today:string){
 if(!campus||!moduleAllowed(role,'leads')||!moduleAllowed(role,'calendar'))return [];
 const visits=rows.filter(x=>x.kind==='appointments'&&x.campusId===campus&&validCalendarDay(x.date));
 return rows.flatMap(lead=>{
  if(lead.kind!=='leads'||lead.campusId!==campus||['Enrolled','Closed'].includes(lead.status))return [];
  const history=visits.filter(x=>x.personId===lead.id&&x.status!=='Cancelled').sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
  const missed=history[0]?.status==='No-show'&&history[0].date<=today;
  if(!missed&&!(validCalendarDay(lead.followUp)&&lead.followUp<=today))return [];
  return [{lead,missed,date:missed?history[0].date:lead.followUp}];
 }).sort((a,b)=>Number(b.missed)-Number(a.missed)||a.date.localeCompare(b.date));
}
