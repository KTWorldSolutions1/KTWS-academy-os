import type {RecordData as R} from './training.ts';
import {enterpriseAdmissions} from './academy-enterprise.ts';
import {validCalendarDay} from './group-plan.ts';

export function admissionsQueue(rows:R[],campus:string,role:string,employee:string,day:string){
 if(!campus||!enterpriseAdmissions.includes(role)||!validCalendarDay(day))return [];
 const local=rows.filter(r=>r.campusId===campus);
 return local.filter(r=>r.kind==='leads'&&!['Closed','Enrolled'].includes(r.status)).map(lead=>{
  const related=local.filter(x=>x.personId===lead.id||x.kind==='tasks'&&x.leadId===lead.id);
  const visits=related.filter(x=>x.kind==='appointments'&&validCalendarDay(x.date)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const tasks=related.filter(x=>x.kind==='tasks'&&!['Complete','Completed','Cancelled'].includes(x.status));
  const next=visits.find(x=>['Scheduled','Confirmed'].includes(x.status)&&x.date>=day);
  const last=visits.filter(x=>x.status!=='Cancelled'&&x.date<=day).at(-1);
  const application=local.find(x=>x.kind==='enrollments'&&x.leadId===lead.id&&x.status!=='Cancelled');
  const mine=!!employee&&[lead,...tasks,...visits.filter(x=>['Scheduled','Confirmed'].includes(x.status))].some(x=>x.assignedTo===employee||x.ownerId===employee);
  const due=!!(validCalendarDay(lead.followUp)&&lead.followUp<=day||tasks.some(x=>validCalendarDay(x.due)&&x.due<=day));
  const missed=!next&&['No-show','Missed'].includes(last?.status);
  const today=next?.date===day;
  return {lead,application,visits,tasks,mine,due,missed,today,next,priority:missed?0:today?1:due?2:3};
 }).sort((a,b)=>a.priority-b.priority||String(a.lead.followUp||'9999').localeCompare(String(b.lead.followUp||'9999'))||a.lead.name.localeCompare(b.lead.name));
}
export function partnerResults(rows:R[],campus:string,role:string){
 if(!enterpriseAdmissions.includes(role)||!campus)return [];
 const local=rows.filter(x=>x.campusId===campus);
 return local.filter(x=>x.kind==='partners').map(partner=>{
  const referrals=local.filter(x=>x.kind==='referrals'&&x.partnerId===partner.id);
  const leads=local.filter(x=>x.kind==='leads'&&(x.partnerId===partner.id||referrals.some(r=>r.leadId===x.id)));
  const applications=local.filter(x=>x.kind==='enrollments'&&x.status!=='Cancelled'&&leads.some(l=>l.id===x.leadId));
  const converted=leads.filter(l=>local.some(s=>s.kind==='students'&&s.sourceLead===l.id&&s.id===l.studentId&&s.status!=='Enrollment pending'));
  return {partner,leads,referrals:referrals.length,applications:new Set(applications.map(a=>a.leadId)).size,converted:converted.length};
 }).sort((a,b)=>b.converted-a.converted||b.leads.length-a.leads.length||a.partner.name.localeCompare(b.partner.name));
}

export function visitIssue(r:R,old:R|undefined,rows:R[],role:string){
 if(!r.admissionVisit&&!old?.admissionVisit)return;
 if(r.kind!=='appointments'||r.admissionVisit!==true||!enterpriseAdmissions.includes(role))return 'Admissions access required for this visit.';
 if(old&&(old.personId!==r.personId||old.campusId!==r.campusId))return 'Keep the original inquiry and campus.';
 const lead=rows.find(x=>x.kind==='leads'&&x.id===r.personId&&x.campusId===r.campusId);
 if(!lead||(!old&&['Closed','Enrolled'].includes(lead.status)))return 'Select an active campus inquiry.';
 if(!r.ownerId||r.ownerId!==r.assignedTo||!rows.some(x=>x.kind==='staff'&&x.id===r.ownerId&&x.status==='Active'&&x.campusIds?.includes(r.campusId)&&enterpriseAdmissions.includes(x.accessRole)))return 'Choose an active campus admissions employee.';
 if(!validCalendarDay(r.date)||![r.start,r.end].every(t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))||r.end<=r.start)return 'Choose a valid visit date and time range.';
}

export function reviewIssue(r:R,old:R|undefined,rows:R[],role:string){
 if(!r.admissionReview&&!old?.admissionReview)return;
 if(!enterpriseAdmissions.includes(role)||r.kind!=='tasks'||!r.operationsCase||r.admissionReview!==true||r.signalKey!==r.personId+':sales'||r.category!=='General follow-up')return 'Invalid admissions review.';
 if(old&&(old.personId!==r.personId||old.campusId!==r.campusId||old.status==='Complete'))return 'This review cannot be moved or reopened.';
 const local=rows.filter(x=>x.campusId===r.campusId);
 const lead=local.find(x=>x.kind==='leads'&&x.id===r.personId);
 if(!lead||!validCalendarDay(r.due)||!old&&(r.status!=='Open'||!validCalendarDay(lead.followUp)||lead.followUp>r.due||['Closed','Enrolled'].includes(lead.status)))return 'Check the inquiry and due date.';
 if(!rows.some(x=>x.kind==='staff'&&x.status==='Active'&&x.id===r.assignedTo&&x.campusIds?.includes(r.campusId)&&enterpriseAdmissions.includes(x.accessRole)))return 'Choose a campus admissions employee.';
 if(!old&&local.some(x=>x.kind==='tasks'&&x.id!==r.id&&(x.personId===lead.id||x.leadId===lead.id)&&!['Complete','Completed','Cancelled'].includes(x.status)))return 'Review the existing task first.';
}
