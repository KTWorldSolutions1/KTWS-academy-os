import {inputTypes,reviewFields,type Field} from '../../lib/process-form';
import type {RecordData as R} from '../../lib/training';

export default function ProcessForm({item,rows,set}:{item:R;rows:R[];set:(r:R)=>void}){
 if(item.workType==='Process form'){
  const fields:Field[]=item.fields||[];
  function update(i:number,patch:Partial<Field>){set({...item,fields:fields.map((f,j)=>j===i?{...f,...patch}:f)})}
  return <section style={{gridColumn:'1/-1'}} aria-label="Process form designer">
   <h4>Academy Studio · Internal process form</h4>
   <p>Open saves a draft. Complete publishes a version for campus process reviews. Cancelled retires the form. Saved responses retain their original fields.</p>
   <label><input type="checkbox" checked={!!item.forApplications} onChange={e=>set({...item,forApplications:e.target.checked})}/>Include these fields on new Enrollment 360 applications</label>
   <small>Only one published form per campus can supply application fields. Retire the previous selection first. Labels and responses are visible to staff with application access.</small>
   {fields.map((field,i)=><fieldset key={i} className="ent-fields"><legend>Field {i+1}</legend>
    <label>Field label<input maxLength={80} value={field.label} onChange={e=>update(i,{label:e.target.value})}/></label>
    <label>Input type<select value={field.type} onChange={e=>update(i,{type:e.target.value})}>{inputTypes.map(t=><option key={t}>{t}</option>)}</select></label>
    <label><input type="checkbox" checked={field.required} onChange={e=>update(i,{required:e.target.checked})}/>Required</label>
    <button onClick={()=>set({...item,fields:fields.filter((_,j)=>i!==j)})}>Remove field</button>
   </fieldset>)}
   <button disabled={fields.length>=12} onClick={()=>set({...item,fields:[...fields,{label:'',type:'Text',required:true}]})}>Add field</button>
  </section>
 }
 if(item.workType!=='Process review')return null;
 const forms=rows.filter(r=>r.kind==='enterprise-work'&&r.section==='automation'&&r.workType==='Process form'&&r.status==='Complete'&&r.campusId===item.campusId);
 const fields=reviewFields(item,item.formFields?item:undefined,forms);
 const locked=!!item.formFields;
 return <section style={{gridColumn:'1/-1'}} aria-label="Process review fields">
 {locked?<h4>Saved form · version {item.formVersion}</h4>:<label>Published campus form<select value={item.formId||''} onChange={e=>{
  const form=forms.find(r=>r.id===e.target.value);
  set({...item,formId:form?.id,formVersion:form?.revision,answers:form?.fields.map(()=>'')});
 }}><option value="">No custom fields</option>{forms.map(f=><option value={f.id} key={f.id}>{f.name} · v{f.revision}</option>)}</select></label>}
 {fields&&<p>Internal operations only. Keep personal, medical and financial details out of these fields.</p>}
 {fields?.map((field,i)=>{
  const change=(value:string)=>set({...item,answers:item.answers.map((v:string,j:number)=>i===j?value:v)});
  return <label key={i}>{field.label}{field.required?' (required)':''}
   {field.type==='Yes or no'?<select value={item.answers[i]} onChange={e=>change(e.target.value)}><option value="">Choose</option><option>Yes</option><option>No</option></select>:
   <input type={field.type.toLowerCase()} maxLength={500} value={item.answers[i]} onChange={e=>change(e.target.value)}/>}</label>
 })}
 </section>
}
