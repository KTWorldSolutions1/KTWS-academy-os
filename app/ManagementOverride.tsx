import {useState} from 'react';
import {choices,decisionId,decisionFor,values,dates,authority,fieldValue} from '../lib/management';
import {activeSessions,type RecordData as R} from '../lib/training';

export default function ManagementOverride({record,records,role,save,busy,initial}:{record:R;records:R[];role:string;save:(items:R[])=>Promise<boolean>;busy:boolean;initial?:string}){
 const s=records.find(x=>x.id===record.id)||record;
 const actions=choices[s.kind]?.filter(v=>v!=='Approval decision'||s.workType==='Approval request');
 const [field,pick]=useState(initial||actions?.[0]),[notice,say]=useState('');
 if(!authority(role)||!actions||!s.campusId)return null;
 const old=decisionFor(records,s,field);
 const options=field==='Cohort'?records.filter(c=>c.kind==='classes'&&c.campusId===s.campusId&&c.program===s.program).map(c=>[c.id,c.name]):values[field]?.map(v=>[v,v]);
 const actual=['Application hold','Approval decision','Attendance correction','Training hours correction','Cohort','Training phase','Task disposition','Deadline','Reschedule'].includes(field);
 const current=actual?fieldValue(s,field):old?.next;
 const label=(v:string)=>options?.find(([id])=>id===v)?.[1]||v;
 return <details open={initial?true:undefined} className="sg-management">
 <summary>Management Override · {s.name}</summary>
 <label>Change<select value={field} onChange={e=>{pick(e.target.value);say('')}}>{actions.map(x=><option key={x}>{x}</option>)}</select></label>
 <p>Current · {label(current)||'No administrative decision'} {old?.followUp&&' · Follow up: '+old.followUp}</p>
 <p>{actual?'This updates the linked record after normal validation.':field==='School graduation'?'Updates school status only. Training, testing and federal evidence stay separate.':field==='CDL issuance'?'Record the verified license reference separately from the test result.':'Records an administrative decision. Use the original workflow to change evidence, approvals or hours.'}</p>
 <form key={field+old?.revision} onSubmit={async e=>{
  e.preventDefault();const form=e.currentTarget,data=Object.fromEntries(new FormData(form));
  const item={id:decisionId(s.id,field),kind:'management-decisions',name:field,status:'Recorded',campusId:s.campusId,target:s.id,targetRevision:s.revision,field,revision:old?.revision,...data,confirmed:data.confirmed==='on'};
  say('Saving…');const ok=await save([item]);say(ok?'Saved. Review the updated record and any follow-up in Campus command.':'Not saved. Check the message, refresh and review the record.');
  if(ok)form.reset();
 }}>
 <label>Proposed change{options?<select aria-label="Proposed change" name="next" required defaultValue=""><option value="">Choose</option>{options.map(([id,title])=><option value={id} key={id}>{title}</option>)}</select>:<input name="next" required maxLength={180} type={dates.includes(field)?'date':'text'}/>}</label>
 {field==='Application hold'&&<label>Review date for deferral<input type="date" name="reviewOn"/></label>}
 {['Attendance correction','Training hours correction'].includes(field)&&<label>Segment<select name="segment" required defaultValue=""><option value="">Choose the original entry</option>
 {activeSessions(s).filter((x:any)=>x.id&&(field==='Attendance correction'||x.start&&x.end)).map((x:any)=><option key={x.id} value={x.id}>{x.date} · {x.phase} · {x.start}–{x.end} · {x.hours} h · {x.instructor}</option>)}</select></label>}
 {field==='Training hours correction'&&<><label>Actual start<input type="time" name="start" required/></label><label>Actual end<input type="time" name="end" required/></label><label>Break minutes<input type="number" name="breakMinutes" min="0" required/></label></>}
 <label>Reason<input name="reason" minLength={5} required maxLength={500}/></label>
 <label>Management notes<textarea name="notes" minLength={5} maxLength={1000} required/></label>
 <label>Evidence or resolution reference<input name="reference" maxLength={500} placeholder="File or register reference only"/></label>
 <label>Deferred work, if any<input name="followUp" defaultValue={old?.followUp||''} maxLength={500}/></label>
 <label><input type="checkbox" required name="confirmed"/> I confirm this change within my authority.</label>
 <button type="submit" className="sg-primary" disabled={busy}>Save decision</button></form>
 <p role="status">{notice}</p>
 {old&&<details><summary>Decision history</summary>{[...old.history].reverse().map((h:any)=><p key={h.at}>{h.at} · {records.find(x=>x.id===h.actor)?.name||h.role} · {label(h.previous)} → {label(h.next)} · {h.reason} · {h.notes} · {h.reference} · {h.followUp}</p>)}</details>}
 </details>
}

export function ManagementPicker({records,role,save,busy,campus}:{records:R[];role:string;save:(items:R[])=>Promise<boolean>;busy:boolean;campus:string}){
 const [id,select]=useState(''),[query,search]=useState('');
 if(!authority(role))return null;
 const rows=records.filter(r=>Object.hasOwn(choices,r.kind)&&r.campusId===campus);
 const record=rows.find(r=>r.id===id);
 return <details className="sg-management"><summary>Management Override</summary>
 <label>Find a record<input type="search" value={query} onChange={e=>{search(e.target.value);select('')}} placeholder="Student number, name or task"/></label>
 <label>Record<select aria-label="Record" value={id} onChange={e=>select(e.target.value)}><option value="">Choose the record to correct</option>
 {rows.filter(r=>[r.name,r.studentNumber,r.kind,r.workType].join(' ').toLowerCase().includes(query.trim().toLowerCase())).map(r=><option key={r.id} value={r.id}>{r.workType||r.kind} · {r.name} {r.studentNumber||r.date||''}</option>)}</select></label>
 {record&&<ManagementOverride key={id} initial={choices[record.kind][0]} record={record} records={records} role={role} save={save} busy={busy}/>}</details>
}
