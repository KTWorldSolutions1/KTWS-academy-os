'use client';
import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {activeSessions,instructionHours,recordedTrainingHours,today} from '../lib/training';
import {attendanceTotals} from "../lib/attendance";
import {historicalTheoryFor,historicalFacts} from "../lib/historical-theory";
import {historicalLedger,attendanceAuditKind,parseAttendanceAudit,sourceAttendanceSummary} from '../lib/polischool-audit';
export default function PoliSchoolAudit({records,saveMany,busy}:{records:R[];saveMany:(r:R[])=>Promise<boolean>;busy:boolean}){
 const [raw,setRaw]=useState(''),[asOf,setAsOf]=useState(today()),[reviewed,setReviewed]=useState(false),[message,setMessage]=useState('');
 const students=records.filter(s=>s.kind==='students'&&s.campusId);
 const {rows,errors}=parseAttendanceAudit(raw,students);
 const snapshots=records.filter(r=>r.kind===attendanceAuditKind).sort((a,b)=>String(b.auditedAt||b.asOf).localeCompare(String(a.auditedAt||a.asOf)));
 async function save(){if(!reviewed||errors.length||!rows.length||!asOf)return;const ok=await saveMany(rows.map(({student,attended,offered,notes})=>({id:crypto.randomUUID(),kind:attendanceAuditKind,name:'PoliSchool attendance snapshot',status:'Needs category reconciliation',campusId:student.campusId,studentId:student.id,source:'PoliSchool',asOf,sourceAttended:attended,sourceOffered:offered,sourceNotes:notes})));if(ok){setRaw('');setReviewed(false);setMessage('Source attendance snapshots saved. No training sessions or graduation records changed.');}else setMessage('Save failed. Review the source rows and retry.');}
 const round=(n:number)=>Math.round(n*100)/100;
 const cohort=students.filter(s=>s.startDate==='2026-11-02'&&records.some(c=>c.kind==='campuses'&&c.id===s.campusId&&/greensboro/i.test(c.name)));
 return <section className="panel source-audit">
 {cohort.length>0&&<details><summary>Greensboro · November 2, 2026 · Review {cohort.length} records</summary>
 <p>Compare each source cutoff with dated records. A zero means no dated hours in that category. Yard instruction does not prove driving. Confirm the original curriculum before clearing requirements.</p>
 {cohort.map(s=>{
 const v=historicalLedger(s,records),history=historicalTheoryFor(s,records),facts=historicalFacts(s,records);
 const rows=activeSessions(s).filter((r:any)=>v&&r.date<=v.asOf);
 const t=attendanceTotals({...s,sessions:rows});
 const cls=records.find(c=>c.kind==='classes'&&c.id===s.classId&&c.campusId===s.campusId&&c.startDate===s.startDate);
 const snap=snapshots.find(r=>r.studentId===s.id&&r.campusId===s.campusId&&r.asOf===v?.asOf);
 return <article key={s.id}><h4>{s.name} · {s.studentNumber} · {s.status}</h4>
 {v?<><p>PoliSchool through {v.asOf} · {v.credited} h credited · {v.recordedThroughDate} h dated · <strong>{v.difference<0?'Excess — review '+(-v.difference)+' h':v.difference+' h pending allocation'}</strong></p>
 <p>Classroom {t.classroom} · Pre-trip {t.preTrip} · Remaining yard {t.range} · Road driving {t.road} · Observation {t.observation} · Unclassified road {t.roadUnclassified} · Other approved (included) {t.other}</p>
 <p>After cutoff {v.subsequent} h · Comparison total {v.comparisonTotal===null?'held':v.comparisonTotal+' h'} · Source review {snap?.auditedAt?.slice(0,10)||'date unavailable'}</p>
 <details><summary>Instructor logs and evidence</summary>{rows.map((r:any,i:number)=><p key={i}>{r.date} · {r.phase} · {r.skill} · {r.mode} · {r.hours} h · {r.instructor||'Check attribution'}</p>)}<p>{snap?.sourceNotes}</p></details></>:<p>Source total needed.</p>}
 <p>Class targets (classroom / yard / road) {cls?[cls.theoryHours,cls.yardHours,cls.roadHours].map(n=>n??'—').join(' / '):'Check class'} · Theory average {history?.averagePercent!=null?history.averagePercent+'%':'Review'} · Evaluations {(s.evaluations||[]).length} · Verified sources {facts.map(r=>r.category).join(', ')||'None recorded'}</p>
 </article>})}</details>}
 <h3>PoliSchool individual attendance audit</h3><p>Compare the vendor's credited attendance against Academy OS dated training evidence. A difference is a reconciliation flag, not automatically missing training, actual driving time, proficiency or a verified category. Paper logs and instruction records must support any correction.</p><div className="tablewrap"><table><thead><tr><th>Student / cohort</th><th>PoliSchool credited / offered</th><th>Academy theory</th><th>Academy dated total (source date)</th><th>Unreconciled difference</th><th>Source and next review</th></tr></thead><tbody>{students.map(s=>{const a=snapshots.filter(x=>x.studentId===s.id&&x.campusId===s.campusId).sort((a,b)=>String(b.asOf).localeCompare(String(a.asOf))||String(b.auditedAt||'').localeCompare(String(a.auditedAt||'')))[0];const total=recordedTrainingHours(s);const comparison=sourceAttendanceSummary(s,records);return <tr key={s.id}><td><b>{s.name}</b><small>{s.cohort||'Unassigned'} · {s.status}</small></td><td>{a?round(a.sourceAttended)+' / '+round(a.sourceOffered)+' h':'Not compared'}</td><td>{round(instructionHours(s,'Classroom'))} h</td><td>{comparison?comparison.recordedThroughDate:round(total)} h</td><td>{comparison?comparison.difference+' h':'—'}</td><td>{a?<details><summary>{a.asOf} · paper/category review</summary><p>{a.sourceNotes||'No additional source notes.'}</p></details>:'Awaiting source snapshot'}</td></tr>})}</tbody></table></div><details><summary>Save reviewed PoliSchool source evidence</summary><p>One row per student: exact name | credited hours | offered hours | source weekly totals and notes. This does not add attendance or alter a cohort.</p><label>Source as-of date<input type="date" value={asOf} onChange={e=>{setAsOf(e.target.value);setReviewed(false)}}/></label><label>PoliSchool source rows<textarea rows={6} value={raw} onChange={e=>{setRaw(e.target.value);setReviewed(false)}} placeholder="Example Student | 120 | 128 | Verified attendance report; paper category review pending"/></label>{errors.map(e=><p className="error" key={e}>{e}</p>)}{rows.length>0&&<p>{rows.length} matched student records · {rows.map(x=>x.student.name).join(', ')}</p>}<label className="checkboxlabel"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I verified the student identities and source totals; these are not classified training hours.</label><button className="primary" type="button" disabled={busy||!reviewed||!!errors.length||!rows.length||!asOf} onClick={save}>Save source attendance snapshots</button>{message&&<p role="status">{message}</p>}</details></section>;
}
