import type {RecordData as R} from './training.ts';
import {enterpriseManagers,enterpriseAdmissions} from './academy-enterprise.ts';
import {validCalendarDay} from './group-plan.ts';

import {docCategories} from './enterprise.ts';
export const filingCategories=docCategories.filter(x=>!['Student profile photo','Public school resource','Daily training log'].includes(x));
export const mailTypes=['Incoming correspondence','Outgoing draft','Document request','Signature request'];
export function pendingFiling(rows:R[],campus:string,student:string,category:string,file:string,id=''){
 return rows.some(x=>x.kind==='enterprise-work'&&x.workType==='Correspondence'&&x.campusId===campus&&x.linkedId===student&&x.category===category&&x.requestedFile===file&&x.id!==id&&!['Complete','Cancelled'].includes(x.status));
}
export function mailIssue(r:R,old:R|undefined,rows:R[],role:string,employee:string){
 const manager=enterpriseManagers.includes(role);
 if(!enterpriseAdmissions.includes(role)||r.section!=='office'||!manager&&r.assignedTo!==employee)return 'Only management may delegate correspondence.';
 const person=rows.find(x=>x.id===r.linkedId&&x.campusId===r.campusId&&['students','leads','partners'].includes(x.kind));
 if(!person||!validCalendarDay(r.due)||!mailTypes.includes(r.category)||typeof r.details!=='string'||!r.details.trim()||!r.assignedTo)return 'Select a campus record, assignee, category, deadline and next action.';
 const fileRequest=['Document request','Signature request'].includes(r.category);
 if(fileRequest&&(person.kind!=='students'||!filingCategories.includes(r.requestedFile)))return 'Choose a student and specify the requested document.';
 if(r.category==='Signature request'&&!['Signed contract','Enrollment agreement','Information release authorization','Student portal authorization'].includes(r.requestedFile))return 'Choose a signable agreement or authorization.';
 if(!old&&fileRequest&&pendingFiling(rows,r.campusId,r.linkedId,r.category,r.requestedFile,r.id))return 'A matching request is open. Review the existing correspondence before requesting it again.';
 if(!old&&r.status!=='Open')return 'Save the initial request before review.';
 if(old){
  if(['Complete','Cancelled'].includes(old.status))return 'Closed correspondence is permanent.';
  if(['category','linkedId','requestedFile'].some(k=>(old[k]||'')!==(r[k]||'')))return 'The original recipient and request are fixed.';
 }
 if(['Complete','Cancelled'].includes(r.status)){
  if(!manager||!r.outcome?.trim()||r.status==='Complete'&&old?.status!=='In review')return 'Management must record an outcome after review.';
  if(r.status==='Complete'&&fileRequest&&!r.fileKey)return 'Select a verified file from the student record.';
 }
 if(r.status==='Complete'&&r.category==='Signature request'&&r.signatureChecked!==true)return 'Review the signature on the verified original.';
 if(r.fileKey&&(!manager||r.status!=='Complete'||!fileRequest||!person.documents?.some((d:R)=>d.key===r.fileKey&&d.category===r.requestedFile&&d.verified===true)))return 'Select a verified student file.';
 if(rows.some(x=>x.id!==r.id&&x.campusId===r.campusId&&x.kind==='enterprise-work'&&x.workType==='Correspondence'&&x.linkedId===r.linkedId&&x.category===r.category&&x.name.trim().toLowerCase()===r.name.trim().toLowerCase()&&!['Complete','Cancelled'].includes(x.status)))return 'Open the existing request instead.';
}
export function mailSnapshot(r:R,old:R|undefined,actor:string,at:string){
 const event={signatureChecked:r.status==='Complete'&&r.category==='Signature request',actor,at,status:r.status,assignedTo:r.assignedTo,due:r.due,details:r.details,outcome:r.outcome||'',filed:!!r.fileKey};
 return {category:r.category,requestedFile:r.requestedFile||'',fileKey:r.fileKey||'',outcome:event.outcome,mailHistory:[...(old?.mailHistory||[]),event]};
}
