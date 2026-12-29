'use client';
import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {activeSessions,instructionHours,recordedTrainingHours,today} from '../lib/training';
import {historicalCategories,historicalEntry,historicalCorrection,intervalIssues} from '../lib/historical-allocation';
import {categoryPlan} from '../lib/training';
import {attendanceTotals} from "../lib/attendance";
import {historicalTheoryFor,historicalFacts} from "../lib/historical-theory";
import {historicalLedger,attendanceAuditKind,parseAttendanceAudit,sourceAttendanceSummary} from '../lib/polischool-audit';
export default function PoliSchoolAudit({records,saveMany,busy,role}:{role?:string;records:R[];saveMany:(r:R[])=>Promise<boolean>;busy:boolean}){
 const [raw,setRaw]=useState(''),[asOf,setAsOf]=useState(today()),[reviewed,setReviewed]=useState(false),[message,setMessage]=useState('');
 const students=records.filter(s=>s.kind==='students'&&s.campusId);
 const {rows,errors}=parseAttendanceAudit(raw,students);
 const snapshots=records.filter(r=>r.kind===attendanceAuditKind).sort((a,b)=>String(b.auditedAt||b.asOf).localeCompare(String(a.auditedAt||a.asOf)));
 async function save(){if(!reviewed||errors.length||!rows.length||!asOf)return;const ok=await saveMany(rows.map(({student,attended,offered,notes})=>({id:crypto.randomUUID(),kind:attendanceAuditKind,name:'PoliSchool attendance snapshot',status:'Needs category reconciliation',campusId:student.campusId,studentId:student.id,source:'PoliSchool',asOf,sourceAttended:attended,sourceOffered:offered,sourceNotes:notes})));if(ok){setRaw('');setReviewed(false);setMessage('Source attendance snapshots saved. No training sessions or graduation records changed.');}else setMessage('Save failed. Review the source rows and retry.');}
 const [drafts,write]=useState<Record<string,any>>({}),[result,report]=useState(''),[group,setGroup]=useState('All cohorts'),[query,setQuery]=useState('');
 const manager=role==='Owner'||role==='Campus manager';
 async function apply(){
  const changes=[];
  for(const s of students){
   const input=drafts[s.id];if(!input?.confirmed)continue;
   try{
    if(input.revision!==s.revision)throw Error('Record changed. Clear the row and review again.');
    const entries=input.replaceId?historicalCorrection(s,records,input):[historicalEntry(s,records,input)];
    changes.push({...s,sessions:[...(s.sessions||[]),...entries.map((entry:any)=>entry.historicalAllocation?{...entry,managementConfirmed:true}:entry)]});
   }catch(e:any){report(s.name+' · '+e.message);return}
  }
  if(!changes.length){report('Confirm each supported row before saving.');return}
  if(!window.confirm('Apply documented historical entries for '+changes.length+' students? This changes training records.'))return;
  if(await saveMany(changes)){report('Saved '+changes.length+' allocations. Check updated totals.');write(Object.fromEntries(Object.entries(drafts).filter(([,d])=>d&&!d.confirmed)))}
  else report('Unable to confirm save. Review the error and current records before retrying.');
 }
 const round=(n:number)=>Math.round(n*100)/100;
 const cohorts=Array.from(new Set(students.map(s=>s.startDate||s.cohort||'Unassigned'))).sort();
 const cohort=students.filter(s=>(group==='All cohorts'||(s.startDate||s.cohort||'Unassigned')===group)&&[s.name,s.studentNumber].some(x=>String(x||'').toLowerCase().includes(query.trim().toLowerCase())));
 return <section className="panel source-audit">
 {students.length>0&&<details open><summary>Daily hours allocation &amp; corrections · all cohorts</summary>
 <div className="formgrid"><label>Cohort<select value={group} onChange={e=>setGroup(e.target.value)}><option>All cohorts</option>{cohorts.map(x=><option key={x}>{x}</option>)}</select></label><label>Find student<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or student number"/></label></div><p>{cohort.length} matching student records. Existing paid or graduated status is never changed here. Source totals are comparison evidence, not new attendance.</p>
 <p>Compare each source cutoff with dated records. A zero means no dated hours in that category. Yard instruction does not prove driving. Confirm the original curriculum before clearing requirements.</p>
 {cohort.map(s=>{
 const v=historicalLedger(s,records),history=historicalTheoryFor(s,records),facts=historicalFacts(s,records);
 const allLogs=activeSessions(s).sort((a:any,b:any)=>String(b.date).localeCompare(String(a.date)));
 const rows=allLogs.filter((r:any)=>v&&r.date<=v.asOf);
 const t=attendanceTotals({...s,sessions:rows});
 const draft=drafts[s.id]||{};
 const put=(key:string,val:any)=>write(prev=>({...prev,[s.id]:{revision:s.revision,...draft,confirmed:false,[key]:val}}));
 const conflicts=rows.flatMap((r:any)=>intervalIssues(s,r,records).map(reason=>r.date+' '+reason));
 const plan=categoryPlan(s,records,s.campusId);
 const cls=records.find(c=>c.kind==='classes'&&c.id===s.classId&&c.campusId===s.campusId&&c.startDate===s.startDate);
 const snap=snapshots.find(r=>r.studentId===s.id&&r.campusId===s.campusId&&r.asOf===v?.asOf);
 return <details className="daily-evidence-student" key={s.id}><summary><strong>{s.name} · {s.studentNumber} · {s.startDate||s.cohort||'Unassigned'}</strong><span>{s.status} · {v?v.difference+' h unreconciled':'No source comparison'}</span></summary>
 {v?<><p>PoliSchool through {v.asOf} · {v.credited} h credited · {v.recordedThroughDate} h dated · <strong>{v.difference<0?'Excess — review '+(-v.difference)+' h':v.difference+' h pending allocation'}</strong></p>
 <p>Classroom {t.classroom} · Pre-trip {t.preTrip} · Remaining yard {t.range} · Road driving {t.road} · Observation {t.observation} · Unclassified road {t.roadUnclassified} · Other approved (included) {t.other}</p>
 <p>Actual range driving (included) {round(t.driving-t.road)} h · Night driving (included) {t.night} h</p>
 {plan&&<p>Current planning comparison only · {plan.categories.map(x=>x.label+' '+round(x.logged)+' / '+x.required+' h').join(' · ')}</p>}
 {conflicts.length>0&&<p role="alert">{[...new Set(conflicts)].join(' · ')}</p>}
 <p>After cutoff {v.subsequent} h · Comparison total {v.comparisonTotal===null?'held':v.comparisonTotal+' h'} · Source review {snap?.auditedAt?.slice(0,10)||'date unavailable'}</p>
 <details><summary>Instructor logs and evidence</summary>{rows.map((r:any,i:number)=><p key={i}>{r.date} · {r.phase} · {r.skill} · {r.mode} · {r.hours} h · {r.instructor||'Check attribution'}</p>)}<p>{snap?.sourceNotes}</p></details></>:<p>Source total needed for missing hours. Existing entries can still be corrected with supporting evidence.</p>}
 {manager&&(!!v&&v.difference>0||allLogs.some((r:any)=>r.id&&['Present','Late','Left early'].includes(r.attendance)))&&<details><summary>Allocate or edit actual daily training</summary><div className="formgrid">
 <label>Action<select aria-label="Action" value={draft.replaceId||''} onChange={e=>{const original=allLogs.find((r:any)=>r.id===e.target.value);const skill=original?(historicalCategories.includes(original.skill)?original.skill:original.phase==='Classroom'?'Classroom':original.mode==='Observation'?(original.phase==='Road'?'Road observation':'Yard observation'):original.mode==='Student driving'?(original.phase==='Road'?'Public road':'Range driving'):'Range instruction'):'';write(prev=>({...prev,[s.id]:{revision:s.revision,replaceId:e.target.value,date:original?.date||'',skill,employeeId:original?.employeeId||records.find(x=>x.kind==='staff'&&x.name===original?.instructor&&x.campusIds?.includes(s.campusId))?.id||'',unitId:original?.unitId||'',start:original?.start||'',end:original?.end||'',breakMinutes:original?.breakMinutes??0,hours:original&&!original.start?original.hours:'',source:'',confirmed:false}}))}}><option value="" disabled={!v||v.difference<=0}>Allocate missing documented hours</option>{allLogs.filter((r:any)=>r.id&&['Present','Late','Left early'].includes(r.attendance)).map((r:any)=><option key={r.id} value={r.id}>Edit {r.date} · {r.phase} · {r.skill||r.mode||'Training'} · {r.hours} h</option>)}</select></label>
 <label>Activity date<input type="date" disabled={!!draft.replaceId} min={s.startDate} max={draft.replaceId?draft.date:v?.asOf} value={draft.date||''} onChange={e=>put('date',e.target.value)}/></label>
 <label>Activity<select aria-label="Activity" value={draft.skill||''} onChange={e=>put('skill',e.target.value)}><option value="">Choose</option>{historicalCategories.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Original instructor<select value={draft.employeeId||''} onChange={e=>put('employeeId',e.target.value)}><option value="">Choose</option>{records.filter(x=>x.kind==='staff'&&x.campusIds?.includes(s.campusId)&&['Instructor','Campus manager'].includes(x.accessRole)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <label>Training vehicle<select value={draft.unitId||''} onChange={e=>put('unitId',e.target.value)}><option value="">Choose for driving</option>{records.filter(x=>x.kind==='fleet'&&x.campusId===s.campusId).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 {['start','end','breakMinutes','hours'].map((key,i)=><label key={key}>{['Actual start','Actual end','Break minutes','Untimed non-driving hours'][i]}<input type={i<2?'time':'number'} min={i<2?undefined:0} step={i===3?'0.01':undefined} value={draft[key]??''} onChange={e=>put(key,e.target.value)}/></label>)}
 <label>Correction reason and original attendance/activity reference (include route and conditions for night driving)<textarea value={draft.source||''} onChange={e=>put('source',e.target.value)}/></label>
 <label><input type="checkbox" checked={!!draft.confirmed} onChange={e=>put('confirmed',e.target.checked)}/>I verified the source, times, assignment and original curriculum for {s.name}</label>
 <p className="muted">Editing preserves the original log and records a documented replacement. It never changes PoliSchool.</p><button type="button" onClick={()=>write(prev=>({...prev,[s.id]:undefined}))}>Clear row</button></div></details>}

<details><summary>All dated logs ({allLogs.length})</summary>{allLogs.map((r:any,i:number)=><p key={r.id||i}>{r.date} · {r.start&&r.end?r.start+'–'+r.end+' · ':''}{r.phase} · {r.skill||r.mode} · {r.hours} h · {r.instructor} {r.notes?' · '+r.notes:''}</p>)}</details>
 <p>Class targets (classroom / yard / road) {cls?[cls.theoryHours,cls.yardHours,cls.roadHours].map(n=>n??'—').join(' / '):'Check class'} · Theory average {history?.averagePercent!=null?history.averagePercent+'%':'Review'} · Evaluations {(s.evaluations||[]).length} · Verified sources {facts.map(r=>r.category).join(', ')||'None recorded'}</p>
 </details>})}{manager&&<><button disabled={busy} type="button" onClick={apply}>Approve and save confirmed rows</button><p role="status">{result}</p></>}</details>}
 <h3>PoliSchool individual attendance audit</h3><p>Compare the vendor's credited attendance against Academy OS dated training evidence. A difference is a reconciliation flag, not automatically missing training, actual driving time, proficiency or a verified category. Paper logs and instruction records must support any correction.</p><div className="tablewrap"><table><thead><tr><th>Student / cohort</th><th>PoliSchool credited / offered</th><th>Academy theory</th><th>Academy dated total (source date)</th><th>Unreconciled difference</th><th>Source and next review</th></tr></thead><tbody>{students.map(s=>{const a=snapshots.filter(x=>x.studentId===s.id&&x.campusId===s.campusId).sort((a,b)=>String(b.asOf).localeCompare(String(a.asOf))||String(b.auditedAt||'').localeCompare(String(a.auditedAt||'')))[0];const total=recordedTrainingHours(s);const comparison=sourceAttendanceSummary(s,records);return <tr key={s.id}><td><b>{s.name}</b><small>{s.cohort||'Unassigned'} · {s.status}</small></td><td>{a?round(a.sourceAttended)+' / '+round(a.sourceOffered)+' h':'Not compared'}</td><td>{round(instructionHours(s,'Classroom'))} h</td><td>{comparison?comparison.recordedThroughDate:round(total)} h</td><td>{comparison?comparison.difference+' h':'—'}</td><td>{a?<details><summary>{a.asOf} · paper/category review</summary><p>{a.sourceNotes||'No additional source notes.'}</p></details>:'Awaiting source snapshot'}</td></tr>})}</tbody></table></div><details><summary>Save reviewed PoliSchool source evidence</summary><p>One row per student: exact name | credited hours | offered hours | source weekly totals and notes. This does not add attendance or alter a cohort.</p><label>Source as-of date<input type="date" value={asOf} onChange={e=>{setAsOf(e.target.value);setReviewed(false)}}/></label><label>PoliSchool source rows<textarea rows={6} value={raw} onChange={e=>{setRaw(e.target.value);setReviewed(false)}} placeholder="Example Student | 120 | 128 | Verified attendance report; paper category review pending"/></label>{errors.map(e=><p className="error" key={e}>{e}</p>)}{rows.length>0&&<p>{rows.length} matched student records · {rows.map(x=>x.student.name).join(', ')}</p>}<label className="checkboxlabel"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I verified the student identities and source totals; these are not classified training hours.</label><button className="primary" type="button" disabled={busy||!reviewed||!!errors.length||!rows.length||!asOf} onClick={save}>Save source attendance snapshots</button>{message&&<p role="status">{message}</p>}</details></section>;
}
