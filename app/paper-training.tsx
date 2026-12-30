'use client';
import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {today} from '../lib/training';
import {returningStudent} from '../lib/returning-training';
import {paperTrainingKind,paperTrainingRoles,paperHourFields,paperHourLabels,paperTrainingFor,paperTrainingComparison,paperTrainingProblem,paperTrainingTotal} from '../lib/paper-training';

export function PaperTrainingSummary({student,records}:{student:R;records:R[]}){
 const v=paperTrainingComparison(student,records);if(!v)return null;
 return <section className="notice"><h4>Approved historical paper training summary</h4><p>{v.paper.from} through {v.paper.through} · approved {v.paper.approvedAt?.slice(0,10)} · original paper files.</p>
 <div className="tablewrap"><table><thead><tr>{paperHourFields.map(k=><th key={k}>{paperHourLabels[k]}</th>)}<th>Paper total</th></tr></thead><tbody><tr>{paperHourFields.map(k=><td key={k}>{v.paper.hours[k]} h</td>)}<td><strong>{v.total} h</strong></td></tr></tbody></table></div>
 <p>Digital attendance in the same interval: {v.datedThrough} h (comparison only). Digital attendance after cutoff: {v.later} h. Paper total + later digital attendance: <strong>{v.combined} h</strong>.</p>
 <p>Paper totals replace the overlapping digital period in this comparison; they are not daily timed logs. Original daily attendance, driver-seat verification, graduation and TPR checks remain separate.</p>
 {v.paper.reference&&<small>Paper source: {v.paper.reference}</small>}</section>;
}

export default function PaperTrainingImport({records,role,saveMany,busy}:{records:R[];role:string;saveMany:(r:R[])=>Promise<boolean>;busy:boolean}){
 const students=records.filter(s=>s.kind==='students'&&s.campusId&&s.startDate);
 const cohortKey=(s:R)=>s.campusId+'|'+s.startDate;
 const groups=Array.from(new Set(students.map(cohortKey))).sort();
 const suggested=students.find(s=>returningStudent(s,records,today()));
 const [group,setGroup]=useState(suggested?cohortKey(suggested):groups[0]||'');
 const [through,setThrough]=useState(''),[raw,setRaw]=useState<Record<string,Record<string,string>>>({}),[reference,setReference]=useState(''),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState('');
 const roster=students.filter(s=>cohortKey(s)===group).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const selected=roster.filter(s=>Object.values(raw[s.id]||{}).some(v=>v.trim()!==''));
 const change=(id:string,key:string,value:string)=>{setRaw(old=>({...old,[id]:{...old[id],[key]:value}}));setConfirmed(false);setMessage('')};
 const build=(s:R)=>({id:'paper-draft:'+s.id,kind:paperTrainingKind,name:'Approved historical paper training summary',status:'Approved paper summary',campusId:s.campusId,studentId:s.id,from:s.startDate,through,reference:(raw[s.id]?.reference||reference).trim(),supersedes:paperTrainingFor(s,records)?.id||'',hours:Object.fromEntries(paperHourFields.map(k=>[k,raw[s.id]?.[k]?.trim()?Number(raw[s.id][k]):null])),confirm:true});
 const batch=selected.map(build);
 const errors=batch.map((r,i)=>({name:selected[i].name,issue:paperTrainingProblem(r,undefined,records,batch,role,today())})).filter(x=>x.issue);
 async function approve(){
  if(!paperTrainingRoles.includes(role)||!confirmed||!batch.length||errors.length||batch.length>60)return;
  if(!window.confirm('Approve the cumulative paper summaries for '+batch.length+' students using the original records? Existing daily logs will not change.'))return;
  if(await saveMany(batch.map(r=>({...r,id:crypto.randomUUID()})))){setMessage('Approved '+batch.length+' paper summaries. No daily attendance was added or overwritten.');setRaw({});setConfirmed(false)}else setMessage('Save failed. Refresh and review the current summaries before retrying.');
 }
 if(!paperTrainingRoles.includes(role)||!groups.length)return null;
 return <details className="panel"><summary>Bulk historical paper-record import</summary><p>Enter one cumulative row per student from their original paper records, including any training already recorded digitally during the same period. No scans or daily timestamps required. Leave unknown totals blank and approve only complete rows; do not enter a target as evidence.</p>
 <div className="formgrid"><label>Paper-record cohort<select value={group} onChange={e=>{setGroup(e.target.value);setRaw({});setConfirmed(false);setMessage('')}}>{groups.map(g=><option key={g} value={g}>{records.find(r=>r.kind==='campuses'&&r.id===g.split('|')[0])?.name||'Campus'} · {g.split('|')[1]}</option>)}</select></label><label>Paper totals through date<input type="date" max={today()} min={roster[0]?.startDate} value={through} onChange={e=>{setThrough(e.target.value);setConfirmed(false)}}/></label><label>Paper-file reference (shared)<input value={reference} maxLength={500} placeholder="Physical register / student paper file location" onChange={e=>{setReference(e.target.value);setConfirmed(false)}}/></label></div>
 <p>{roster.length} students · {batch.length} entered rows. Night driving is included in highway driving. Other training must not overlap the listed categories. Enter an explicit zero only when documented.</p>
 <div className="tablewrap"><table><thead><tr><th>Student</th>{paperHourFields.map(k=><th key={k}>{paperHourLabels[k]}</th>)}<th>Total</th><th>Individual paper reference (optional)</th><th>Approved paper summary</th></tr></thead><tbody>{roster.map(s=>{const p=paperTrainingFor(s,records);const h=raw[s.id]||{};return <tr key={s.id}><td><strong>{s.name}</strong><small>{s.studentNumber||s.startDate}</small></td>{paperHourFields.map(k=><td key={k}><input type="number" min="0" step="0.01" aria-label={s.name+' '+paperHourLabels[k]} value={h[k]??''} onChange={e=>change(s.id,k,e.target.value)} style={{minWidth:'5rem'}}/></td>)}<td>{paperHourFields.every(k=>h[k]?.trim())?paperTrainingTotal(h)+' h':'—'}</td><td><input aria-label={s.name+' paper file reference'} value={h.reference||''} onChange={e=>change(s.id,'reference',e.target.value)} maxLength={500}/></td><td>{p?<details><summary>{paperTrainingTotal(p.hours)} h · {p.through}</summary><button type="button" onClick={()=>{setRaw(old=>({...old,[s.id]:{...Object.fromEntries(paperHourFields.map(k=>[k,String(p.hours[k])])),reference:p.reference}}));setConfirmed(false)}}>Copy prior totals for review</button><p>{paperHourFields.map(k=>paperHourLabels[k]+': '+p.hours[k]+' h').join(' · ')}</p></details>:'Not imported'}</td></tr>})}</tbody></table></div>
 {errors.map(e=><p className="error" key={e.name}>{e.name}: {e.issue}</p>)}
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed the original paper records and confirm these exact cumulative totals, categories, identities and cutoff. I am not entering targets or simulated sessions.</label>
 <button type="button" className="primary" onClick={approve} disabled={busy||!confirmed||!batch.length||batch.length>60||errors.length>0}>Approve paper summaries ({batch.length})</button><p role="status">{message}</p><p className="muted">A new approved snapshot supersedes the previous paper summary for that student. Existing timed logs remain unchanged. This is not automatic regulatory certification.</p></details>;
}
