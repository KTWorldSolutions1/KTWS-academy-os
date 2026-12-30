import {channels,catalystIssue} from './catalyst.ts';
import {controlIssue} from './department-controls.ts';
import {inventoryProblem} from './resources.ts';
import {forecast} from './forecast.ts';
import {validCalendarDay} from './group-plan.ts';
import {assignmentIssue} from './assignment-workflow.ts';
import type {RecordData as R} from './training';
import {classSeats,enrollmentChecks} from './admissions.ts';
import {latestEvidence} from './student-documents.ts';
export const enterpriseManagers=['Owner','Regional admin','Campus manager'];
export const enterpriseAdmissions=[...enterpriseManagers,'Enrollment specialist','Admin assistant'];
export const enterpriseRoles=[...enterpriseAdmissions,'Front desk'];
export const enterpriseSections=[
 {id:'enrollment',name:'Admissions & Enrollment',tools:['leads','event-intake','classes'],roles:enterpriseRoles},
 {id:'catalyst',name:'Growth Intelligence',tools:['intelligence'],roles:enterpriseAdmissions},
 {id:'research',name:'Research findings & reviews',tools:['school-knowledge'],roles:enterpriseAdmissions},
 {id:'outreach',name:'Outreach & Partners',tools:['growth','partners','mous','agency','employment-offers'],roles:enterpriseAdmissions},
 {id:'marketing',name:'Marketing Studio',tools:['templates'],roles:enterpriseAdmissions},
 {id:'registrar',name:'Registrar & Records',tools:['students','document-center','rosters','student-id-studio','student-access','audit','student-communications','student-portal-preview'],roles:enterpriseAdmissions},
 {id:'finance',name:'Finance & Funding',tools:['student-payments','finance','funding','sponsorships','funding-invoices'],roles:enterpriseAdmissions},
 {id:'office',name:'Front Office',tools:['calendar','tasks','staff-messenger','school-notices','operations','safety'],roles:enterpriseRoles},
 {id:'hr',name:'People & HR',tools:['staff','credentials','shifts','timeclock','payroll-report'],roles:enterpriseManagers},
 {id:'automation',name:'Executive & Automation',tools:['overview','insights','attention','manager-brief','weekly-staff-reports','innovation-studio'],roles:enterpriseManagers}
];
export const requestTypes=['Schedule change','Attendance correction','Refund','Purchase','Equipment','Employee request','Additional training'];
export const workTypes={
 catalyst:[...channels],
 recruiting:['Recruiter follow-up','Tour follow-up','Reactivation review'],
 research:['Regulatory research','Market research','Funding research','Community opportunity','State DMV requirements','Recruitment event','Competitor tuition','Employer demand','Referral partner','Labor market','Industry growth'],
 outreach:['Partner follow-up','Referral review','Meeting plan'],
 marketing:['Campaign','Content draft','Reputation review'],
 registrar:['Duplicate review','Record reconciliation','Migration review','Approval request'],
 finance:['Sponsor allocation','Tuition quote','Budget proposal','Expense review','Enrollment forecast','Purchase order'],
 office:['Correspondence','Desk checklist','Visitor check-in','Incoming message','Incoming call','Campus tour','Office request','Supply request','Student support request'],
 hr:['Leave request','Hiring review','Credential follow-up','Staff feedback'],
 automation:['Automation proposal','Inventory item','Quality review','Workflow rule','Executive action','Process review','Process form']
} as Record<string,string[]>;
export const enrollmentSteps=['Identity & profile','Contact details','Eligibility review','Program selection','Funding plan','Required documents','Agreements & disclosures','Training clearance','Class assignment','Final approval'];
for(const [section,types] of Object.entries(workTypes))if(section!=='catalyst')types.push('Shift handoff');
const normalize=(v:unknown)=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
const phone=(v:unknown)=>String(v||'').replace(/\D/g,'').slice(-10);
export function matchesIdentity(a:R,b:R){return !!((normalize(a.email)&&normalize(a.email)===normalize(b.email))||(phone(a.phone).length===10&&phone(a.phone)===phone(b.phone))||(normalize(a.name)&&normalize(a.name)===normalize(b.name)));}
export function enterpriseSectionAllowed(role:string,section:string){return !!enterpriseSections.find(s=>s.id===(section==='recruiting'?'enrollment':section)&&s.roles.includes(role));}
export function enterpriseRecordAllowed(role:string,r:R){return enterpriseSectionAllowed(role,r.section)&&(r.workType!=='Correspondence'||enterpriseAdmissions.includes(role))&&(!['Purchase order','Sponsor allocation'].includes(r.workType)||enterpriseManagers.includes(role))&&!(role==='Front desk'&&r.section==='office'&&r.workType==='Student support request');}
export function permittedWork(role:string,r:R,employeeId?:string){
 if(!enterpriseRecordAllowed(role,r))return false;
 if(enterpriseManagers.includes(role))return true;
 if(['Student support request','Correspondence'].includes(r.workType))return !!employeeId&&r.assignedTo===employeeId;
 return true;
}
export function workProblem(r:R,old:R|undefined,records:R[],role:string){
 if(!enterpriseRecordAllowed(role,r)||!workTypes[r.section]?.includes(r.workType))return 'This department is outside your role.';
 if(!records.some(x=>x.kind==='campuses'&&x.id===r.campusId))return 'Select a valid campus.';
 if(old&&(old.section!==r.section||old.workType!==r.workType||old.campusId!==r.campusId))return 'Department, type and campus are fixed.';
 if(typeof r.name!=='string'||!String(r.name||'').trim()||String(r.name).length>160||String(r.details||'').length>4000)return 'Enter a title and up to 4,000 characters of notes.';
 if(!['Open','In review','Complete','Cancelled'].includes(r.status))return 'Invalid workflow status.';
 if(['Complete','Cancelled'].includes(r.status)&&!enterpriseManagers.includes(role)&&['finance','hr','registrar','research','automation'].includes(r.section))return 'Management must review this work item.';
 if(r.due&&!validCalendarDay(r.due))return 'Choose a valid due date.';
 if(r.workType==='Shift handoff'&&(!r.assignedTo||!r.due||typeof r.details!=='string'||!r.details.trim()))return 'Choose a recipient, deadline and handoff notes.';
 if(r.workType==='Approval request'){
  if(old&&['Complete','Cancelled'].includes(old.status))return 'Closed requests are permanent. Start a new request.';
  if(!requestTypes.includes(r.category)||!r.due||typeof r.details!=='string'||!r.details.trim())return 'Provide a request type, deadline and reason.';
  const reviewer=records.find(x=>x.kind==='staff'&&x.id===r.assignedTo);
  if(!reviewer||!enterpriseManagers.includes(reviewer.accessRole))return 'Choose a campus manager to review this request.';
  if(['Complete','Cancelled'].includes(r.status)&&(!old||old.status!=='In review'||!enterpriseManagers.includes(role)||typeof r.outcome!=='string'||!r.outcome.trim()))return 'Management must document the decision after review.';
 }
 const growthIssue=catalystIssue(r,old,records,enterpriseManagers.includes(role));
 if(growthIssue)return growthIssue;
 const issue=controlIssue(r,old,records);
 if(issue)return issue;
 if(r.workType==='Purchase order'){
  if(old&&r.linkedId!==old.linkedId)return 'The stock item on an order is fixed.';
  if(!enterpriseManagers.includes(role)||!records.some(x=>x.kind==='enterprise-work'&&x.workType==='Inventory item'&&x.id===r.linkedId&&x.campusId===r.campusId))return 'Management must select a campus inventory item.';
  if(!String(r.details||'').trim()||!(Number(r.amount)>0))return 'Include vendor, quantity and estimated order cost.';
  if(!['Complete','Cancelled'].includes(r.status)&&records.some(x=>x.kind==='enterprise-work'&&x.workType==='Purchase order'&&x.linkedId===r.linkedId&&x.id!==r.id&&x.campusId===r.campusId&&!['Complete','Cancelled'].includes(x.status)))return 'An open order already exists for this stock code.';
 }
 if(r.workType==='Inventory item'){
  const problem=inventoryProblem(r,old,records);
  if(problem)return problem;
 }
 if(r.workType==='Enrollment forecast'&&!forecast(r.assumptions))return 'Enter all projection inputs with valid costs and whole enrollment counts.';
 if(r.assignedTo){
  const error=assignmentIssue({...r,kind:'tasks'},records);
  if(error)return error;
  const staff=records.find(x=>x.kind==='staff'&&x.id===r.assignedTo);
  if(!enterpriseRecordAllowed(staff?.accessRole,r))return 'Choose an employee authorized for this department.';
 }
 if(r.workType==='Visitor check-in'&&(r.hostId||old?.hostId)){
  if(old&&(old.hostId!==r.hostId||old.appointmentId!==r.appointmentId||r.name!==old.name||r.due!==old.due||old.status!=='Open'||r.status!=='Complete'))return 'Check-in history is fixed. Record a departure only.';
  if(!old){
   if(r.status!=='Open'||!r.due||!String(r.details||'').trim()||!records.some(x=>x.kind==='staff'&&x.id===r.hostId&&x.status==='Active'&&x.campusIds?.includes(r.campusId)))return 'Choose an active campus host and record the visit purpose.';
   if(r.appointmentId&&!records.some(x=>x.id===r.appointmentId&&x.kind==='appointments'&&x.campusId===r.campusId&&x.date===r.due&&['Scheduled','Confirmed'].includes(x.status)))return 'Choose a scheduled appointment on this campus and date.';
   if(records.some(x=>x.kind==='enterprise-work'&&x.workType===r.workType&&x.id!==r.id&&x.campusId===r.campusId&&(r.appointmentId?x.appointmentId===r.appointmentId:x.status==='Open'&&x.hostId===r.hostId&&normalize(x.name)===normalize(r.name))))return 'This visitor has already checked in.';
  }
 }
 if(r.workType==='Student support request'){
  if(old&&old.linkedId&&r.linkedId!==old.linkedId)return 'The student on an existing case cannot be changed.';
  if(old&&['Complete','Cancelled'].includes(old.status)&&!enterpriseManagers.includes(role))return 'Management must reopen a resolved case.';
  if(!r.assignedTo||!r.due||!records.some(x=>x.kind==='students'&&x.campusId===r.campusId&&x.id===r.linkedId))return 'Select a student, case manager and resolution deadline.';
  if(!['Complaint','Investigation','Financial concern','Remediation','Other'].includes(r.category))return 'Choose a support category.';
  if(['Complete','Cancelled'].includes(r.status)&&(!enterpriseManagers.includes(role)||!String(r.outcome||'').trim()))return 'Management must document the outcome to close this case.';
 }
 for(const key of ['outcome','category','relevance','recommendation']){
  if(r[key]!==undefined&&(typeof r[key]!=='string'||r[key].length>2000))return 'Use up to 2,000 characters per field.';
 }
 if(r.sourceUrl){try {const u=new URL(r.sourceUrl);if(u.protocol!=='https:'||u.username||u.password)return 'Use an HTTPS source link.';}catch{return 'Use a valid HTTPS source link.';}}
 if(r.section==='research'&&r.workType!=='Shift handoff'){
  if(typeof r.sourceUrl!=='string'||!r.sourceUrl||!validCalendarDay(r.sourceDate)||typeof r.details!=='string'||!r.details.trim()||!r.relevance?.trim()||!r.recommendation?.trim())return 'Include the source, discovery date, finding, relevance and recommended action.';
  if(r.publishedDate&&(!validCalendarDay(r.publishedDate)||r.publishedDate>r.sourceDate))return 'Publication must be on or before discovery.';
 }
 if(r.linkedId&&!records.some(x=>x.id===r.linkedId&&x.campusId===r.campusId&&['students','leads','partners','appointments','enterprise-work'].includes(x.kind)&&(!['enterprise-work'].includes(x.kind)||enterpriseRecordAllowed(role,x))))return 'Select a record in this campus.';
 if(role==='Front desk'&&(r.linkedId||r.section==='office'&&r.workType==='Student support request'))return 'Send private student cases to administration.';
 if(r.amount!==undefined&&r.amount!==''&&(!Number.isFinite(Number(r.amount))||Number(r.amount)<0||Number(r.amount)>10000000))return 'Enter a valid nonnegative amount.';
 return null;
}
export const enrollmentDocumentCategories=['Enrollment agreement','Driver license','SSN evidence'];
export const clearanceCategories=['Medical qualification evidence','Drug screen authorization','Drug screen result','Commercial learner permit'];
export function enrollmentGate(e:R,s:R|undefined,records:R[],verified:(category:string)=>boolean){
 const c=records.find(x=>x.kind==='classes'&&x.id===e.classId&&x.campusId===e.campusId);
 const sponsor=records.find(x=>x.kind==='sponsorships'&&x.studentId===s?.id&&x.agencyId===e.sponsorId&&x.status==='Authorized'&&x.campusId===e.campusId);
 const sponsorOk=!['Agency sponsorship','Employer sponsorship'].includes(e.fundingMethod)||!!sponsor&&!!sponsor.authorizationDocumentKey&&Number(sponsor.authorizedAmount)>=Number(e.tuition)&&(!sponsor.expiresAt||sponsor.expiresAt>=(c?.startDate||new Date().toISOString().slice(0,10)));
 return [!!s&&s.campusId===e.campusId,!!String(s?.name||'').trim()&&phone(s?.phone).length===10&&/^\S+@\S+\.\S+$/.test(String(s?.email||''))&&!!String(s?.address||'').trim()&&!!String(e.emergencyName||'').trim()&&phone(e.emergencyPhone).length===10,!!e.eligibilityReviewed&&!!String(e.eligibilityNote||'').trim(),!!c&&!!c.program,!!e.fundingReviewed&&!!String(e.fundingNote||'').trim()&&['Self-pay','Agency sponsorship','Employer sponsorship'].includes(e.fundingMethod)&&String(e.tuition??'').trim()!==''&&Number.isFinite(Number(e.tuition))&&Number(e.tuition)>=0&&Number(e.tuition)<=1000000&&Math.abs(Number(e.tuition)*100-Math.round(Number(e.tuition)*100))<0.000001&&sponsorOk,enrollmentDocumentCategories.every(verified),verified('Enrollment agreement')&&!!e.disclosuresDelivered,!!e.clearanceReviewed&&!!String(e.clearanceNote||'').trim(),!!c&&['Open for enrollment','In progress'].includes(c.status)&&(s?.classId===c.id||classSeats(records,c)>0),!!e.approvalRequested];
}
export function enrollmentProblem(e:R,old:R|undefined,student:R|undefined,records:R[],role:string){
 if(!enterpriseAdmissions.includes(role))return 'Admissions access is required.';
 if(!['Application review','Waitlist','Enrolled'].includes(e.status)||!student||student.campusId!==e.campusId||student.enrollmentId!==e.id)return 'Keep the application linked to its campus student profile.';
 if(old&&(old.studentId!==e.studentId||old.campusId!==e.campusId||old.leadId!==e.leadId))return 'Enrollment identity and campus cannot be changed.';
 if(old?.status==='Enrolled')return 'Completed application is permanent. Use the student record for subsequent changes.';
 if(records.some(x=>x.kind==='enrollments'&&x.id!==e.id&&x.studentId===student.id&&x.status!=='Cancelled'))return 'An enrollment already exists for this student.';
 if(e.leadId&&!records.some(l=>l.kind==='leads'&&l.id===e.leadId&&l.campusId===e.campusId&&l.studentId===student.id&&student.sourceLead===l.id))return 'The inquiry and student profile must be linked.';
 if(e.status!=='Enrolled'&&(student.status!=='Enrollment pending'||student.classId||!student.enrollment360Draft))return 'Pending enrollment cannot reserve a class seat or release training.';
 if(e.status==='Enrolled'&&(!enterpriseManagers.includes(role)||student.classId!==e.classId||student.enrollment360Draft||student.status!=='Enrolled'||!enrollmentChecks.every(k=>e.checks?.[k])))return 'Management must approve the complete enrollment and assign its class atomically.';
 return null;
}
export function attachedVerified(s:R|undefined,category:string){return latestEvidence(s,category)?.verified===true;}

