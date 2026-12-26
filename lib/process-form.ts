import type {RecordData as R} from './training.ts';
import {validCalendarDay} from './group-plan.ts';

export const inputTypes=['Text','Number','Date','Yes or no'];
export type Field={label:string;type:string;required:boolean};
export function formIssue(row:R,prior:R|undefined,records:R[]){
 if(row.section!=='automation')return null;
 if(row.workType==='Process form'){
  const fields=row.fields;
  if(!Array.isArray(fields)||!fields.length||fields.length>12)return 'Define one to twelve fields.';
  if(fields.some(f=>!f||typeof f.label!=='string'||!f.label.trim()||f.label.length>80||!inputTypes.includes(f.type)||typeof f.required!=='boolean'))return 'Check each field label, type and requirement.';
  if(new Set(fields.map(f=>f.label.trim().toLowerCase())).size!==fields.length)return 'Field labels must be unique.';
  if(!['Open','Complete','Cancelled'].includes(row.status))return 'Use Open for draft, Complete for published or Cancelled to retire.';
 }
 if(row.workType==='Process review'&&(row.formId||prior?.formId)){
  if(prior?.formId&&(prior.formId!==row.formId||prior.formVersion!==row.formVersion))return 'A saved review keeps its original form version.';
  if(prior?.formId&&['Complete','Cancelled'].includes(prior.status))return 'Closed form responses cannot be rewritten.';
  const fields=reviewFields(row,prior,records);
  if(!fields)return 'Choose a published campus form. Reload if the version changed.';
  const values=row.answers;
  if(!Array.isArray(values)||values.length!==fields.length)return 'Answer each field in the selected form.';
  for(const [i,f] of fields.entries()){
   const v=values[i];
   if(typeof v!=='string'||v.length>500||f.required&&!v.trim())return 'Check '+f.label+' and keep responses under 501 characters.';
   if(!v)continue;
   if(f.type==='Date'&&!validCalendarDay(v)||f.type==='Number'&&!/^-?\d+(\.\d+)?$/.test(v)||f.type==='Yes or no'&&!['Yes','No'].includes(v))return 'Invalid response for '+f.label+'.';
  }
 }
 return null;
}
export function reviewFields(row:R,prior:R|undefined,records:R[]):Field[]|undefined{
 if(prior?.formId)return prior.formFields;
 return records.find(x=>x.kind==='enterprise-work'&&x.section==='automation'&&x.workType==='Process form'&&x.campusId===row.campusId&&x.status==='Complete'&&x.id===row.formId&&x.revision===row.formVersion)?.fields;
}
export function formData(row:R,prior:R|undefined,records:R[]){
 if(row.workType==='Process form')return {...(row.forApplications===true?{forApplications:true}:{}),fields:row.fields.map(({label,type,required}:Field)=>({label:label.trim(),type,required}))};
 if(row.workType==='Process review'&&row.formId)return {formId:row.formId,formVersion:row.formVersion,formFields:reviewFields(row,prior,records),answers:row.answers};
 return {};
}

export function applicationTemplate(r:R){
 return r.kind==='enterprise-work'&&r.section==='automation'&&r.workType==='Process form'&&r.status==='Complete'&&r.forApplications===true;
}
// New applications inherit only published field definitions. Never trust a client snapshot.
export function applicationFields(row:R,old:R|undefined,records:R[]){
 const template=!old&&records.find(x=>x.campusId===row.campusId&&applicationTemplate(x));
 const snapshot=old?.applicationFields||(template?{formId:template.id,formVersion:template.revision,formFields:template.fields}:undefined);
 if(!snapshot)return {};
 const fields:Field[]=snapshot.formFields;
 const answers=old?row.applicationFields?.answers:fields.map(()=>'');
 const required=row.status==='Enrolled'||row.approvalRequested===true;
 const review={section:'automation',workType:'Process review',formId:snapshot.formId,formVersion:snapshot.formVersion,answers};
 const issue=formIssue(review,{...review,formFields:required?fields:fields.map(f=>({...f,required:false}))},[]);
 if(issue)return {issue};
 return {value:{formId:snapshot.formId,formVersion:snapshot.formVersion,formFields:fields,answers}};
}
