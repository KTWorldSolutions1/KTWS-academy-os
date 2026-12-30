'use client';
import PaperTrainingImport,{PaperTrainingSummary} from './paper-training';
import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {activeSessions,instructionHours,recordedTrainingHours,today} from '../lib/training';
import {historicalCategories,historicalEntry,historicalCorrection,intervalIssues,historicalDraftKind,historicalDraftInput,draftPosted} from '../lib/historical-allocation';
import {returningStudent} from '../lib/returning-training';
import {drivingTimeSummary} from '../lib/attendance';
import {categoryPlan} from '../lib/training';
import {attendanceTotals} from "../lib/attendance";
import {historicalTheoryFor,historicalFacts} from "../lib/historical-theory";
import {historicalLedger,attendanceAuditKind,parseAttendanceAudit,sourceAttendanceSummary} from '../lib/polischool-audit';
export default function PoliSchoolAudit({records,saveMany,busy,role}:{role?:string;records:R[];saveMany:(r:R[])=>Promise<boolean>;busy:boolean}){
 const [raw,setRaw]=useState(''),[asOf,setAsOf]=useState(today()),[reviewed,setReviewed]=useState(false),[message,setMessage]=useState('');
 const students=records.filter(s=>s.kind==='students'&&s.campusId);
 const {rows,errors}=parseAttendanceAudit(raw,students);
 const snapshots=records.filter(r=>r.kind===attendanceAuditKind).sort((a,b)=>String(b.auditedAt||b.asOf).localeCompare(String(a.auditedAt||a.asOf)));
 async function save(){if(!reviewed||errors.length||!rows.length||!asOf)return;const ok=await saveMany(rows.map(({student,attended,offered,notes,reportedAttended,reportedOffered})=>({id:crypto.randomUUID(),kind:attendanceAuditKind,name:'PoliSchool attendance snapshot',status:'Needs category reconciliation',campusId:student.campusId,studentId:student.id,source:'PoliSchool',asOf,sourceAttended:attended,sourceOffered:offered,sourceNotes:notes,...(reportedAttended!=null?{sourceReportedAttended:reportedAttended,sourceReportedOffered:reportedOffered}:{})})));if(ok){setRaw('');setReviewed(false);setMessage('Source attendance snapshots saved. No training sessions or graduation records changed.');}else setMessage('Save failed. Review the source rows and retry.');}
 const [drafts,write]=useState<Record<string,any>>({}),[result,report]=useState(''),[group,setGroup]=useState('All cohorts'),[query,setQuery]=useState('');
 const manager=role==='Owner'||role==='Campus manager';
 const [graduatesOnly,setGraduatesOnly]=useState(false);
 const savedDrafts=records.filter(r=>r.kind===historicalDraftKind).sort((a,b)=>String(b.draftedAt||'').localeCompare(String(a.draftedAt||'')));
 async function saveDraft(s:R,input:any){
  if(!manager)return;
  if(await saveMany([{id:crypto.randomUUID(),kind:historicalDraftKind,name:'Historical activity evidence draft',status:'Pending evidence review',studentId:s.id,campusId:s.campusId,input:historicalDraftInput(input)}])){
   report('Draft saved for '+s.name+'. No hours or graduation status changed.');
   write(prev=>({...prev,[s.id]:undefined}));
  }else report('Draft not saved. Review the error before retrying.');
 }
 function loadDraft(s:R,r:R){
  if(draftPosted(s,r))return;
  write(prev=>({...prev,[s.id]:{...historicalDraftInput(r.input),draftId:r.id,revision:s.revision,confirmed:false}}));
  report('Draft loaded. Verify the original evidence before approval.');
 }

 async function apply(){
  const changes=[];
  for(const s of students){
   const input=drafts[s.id];if(!input?.confirmed)continue;
   try{
    if(input.revision!==s.revision)throw Error('Record changed. Clear the row and review again.');
    const working=[...records.filter(r=>!changes.some(c=>c.id===r.id)),...changes];
    const entries=input.replaceId?historicalCorrection(s,working,input):[historicalEntry(s,working,input)];
    if(input.draftId){
     const saved=savedDrafts.find(r=>r.id===input.draftId&&r.studentId===s.id&&r.campusId===s.campusId);
     if(!saved||draftPosted(s,saved))throw Error('Draft is unavailable or was already posted.');
     entries[entries.length-1].id='draft-entry:'+saved.id;
    }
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
 const cohort=students.filter(s=>(!graduatesOnly||returningStudent(s,records,today()))&&(group==='All cohorts'||(s.startDate||s.cohort||'Unassigned')===group)&&[s.name,s.studentNumber].some(x=>String(x||'').toLowerCase().includes(query.trim().toLowerCase())));
 const reviewRequests=cohort.filter(s=>returningStudent(s,records,today())).flatMap(s=>{
  const plan=categoryPlan(s,records,s.campusId);
  if(!plan)return [];
  return plan.categories.filter(row=>['Road driving','Road observation'].includes(row.label)&&row.remaining>0).map(row=>({student:s,skill:row.label==='Road driving'?'Public road':'Road observation'})).filter(({skill})=>!savedDrafts.some(r=>r.studentId===s.id&&r.campusId===s.campusId&&r.input?.skill===skill&&!draftPosted(s,r)));
 });
 async function createReviewRequests(){
  if(!manager||!reviewRequests.length)return;
  if(reviewRequests.length>60){report('Narrow to a cohort or smaller group before creating evidence drafts.');return;}
  if(await saveMany(reviewRequests.map(({student,skill})=>({id:crypto.randomUUID(),kind:historicalDraftKind,name:'Historical activity evidence draft',status:'Pending evidence review',studentId:student.id,campusId:student.campusId,input:{skill}}))))report('Created '+reviewRequests.length+' missing-evidence drafts. No attendance or training hours were posted.');
  else report('Draft creation failed. Refresh before retrying.');
 }
 return <section className="panel source-audit">
 <PaperTrainingImport records={records} role={role||""} saveMany={saveMany} busy={busy}/>
 {students.length>0&&<details open><summary>Daily hours allocation &amp; corrections · all cohorts</summary>
 <div className="formgrid"><label>Cohort<select value={group} onChange={e=>setGroup(e.target.value)}><option>All cohorts</option>{cohorts.map(x=><option key={x}>{x}</option>)}</select></label><label>Find student<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or student number"/></label></div><label><input type="checkbox" checked={graduatesOnly} onChange={e=>setGraduatesOnly(e.target.checked)}/> Graduates and ceremony-recognized students</label><p>{cohort.length} matching student records. Existing paid or graduated status is never changed here. Source totals are comparison evidence, not new attendance.</p>
 {manager&&<button type="button" disabled={busy||!reviewRequests.length||reviewRequests.length>60} onClick={createReviewRequests}>Create missing-road evidence drafts ({reviewRequests.length})</button>}
 <p>Drafts for missing road evidence start with the activity category only. They do not assign a date, truck, instructor or duration until actual evidence is entered.</p>
 <p>Compare each source cutoff with dated records. A zero means no dated hours in that category. Yard instruction does not prove driving. Confirm the original curriculum before clearing requirements.</p>
 {cohort.map(s=>{
 const v=historicalLedger(s,records),history=historicalTheoryFor(s,records),facts=historicalFacts(s,records);
 const allLogs=activeSessions(s).sort((a:any,b:any)=>String(b.date).localeCompare(String(a.date)));
 const rows=allLogs.filter((r:any)=>v&&r.date<=v.asOf);
 const t=attendanceTotals({...s,sessions:rows});
 const draft=drafts[s.id]||{};
 const road=drivingTimeSummary(s),pending=savedDrafts.filter(x=>x.studentId===s.id&&x.campusId===s.campusId);
 const put=(key:string,val:any)=>write(prev=>({...prev,[s.id]:{revision:s.revision,...draft,...(key==='confirmed'?{}:{draftId:undefined}),confirmed:false,[key]:val}}));
 const conflicts=rows.flatMap((r:any)=>intervalIssues(s,r,records).map(reason=>r.date+' '+reason));
 const plan=categoryPlan(s,records,s.campusId);
 const cls=records.find(c=>c.kind==='classes'&&c.id===s.classId&&c.campusId===s.campusId&&c.startDate===s.startDate);
 const snap=snapshots.find(r=>r.studentId===s.id&&r.campusId===s.campusId&&r.asOf===v?.asOf);
 return <details className="daily-evidence-student" key={s.id}><summary><strong>{s.name} · {s.studentNumber} · {s.startDate||s.cohort||'Unassigned'}</strong><span>{s.status} · {v?v.difference+' h unreconciled':'No source comparison'}</span></summary>
 <PaperTrainingSummary student={s} records={records}/>
 {v?<><p>PoliSchool through {v.asOf} · {v.credited} h credited · {v.recordedThroughDate} h dated · <strong>{v.difference<0?'Excess — review '+(-v.difference)+' h':v.difference+' h pending allocation'}</strong></p>
 <p>Classroom {t.classroom} · Pre-trip {t.preTrip} · Remaining yard {t.range} · Road driving {t.road} · Observation {t.observation} · Unclassified road {t.roadUnclassified} · Other approved (included) {t.other}</p>
 <p>Highway observation only {round(road.observationHours)} h · Highway driving {round(road.studentDrivingHours)} h. Yard observation is not highway observation.</p>
 <p>Actual range driving (included) {round(t.driving-t.road)} h · Night driving (included) {t.night} h</p>
 {plan&&<p>Current planning comparison only · {plan.categories.map(x=>x.label+' '+round(x.logged)+' / '+x.required+' h').join(' · ')}</p>}
 {conflicts.length>0&&<p role="alert">{[...new Set(conflicts)].join(' · ')}</p>}
 <p>After cutoff {v.subsequent} h · Comparison total {v.comparisonTotal===null?'held':v.comparisonTotal+' h'} · Source review {snap?.auditedAt?.slice(0,10)||'date unavailable'}</p>
 <details><summary>Instructor logs and evidence</summary>{rows.map((r:any,i:number)=><p key={i}>{r.date} · {r.phase} · {r.skill} · {r.mode} · {r.hours} h · {r.instructor||'Check attribution'}</p>)}<p>{snap?.sourceNotes}</p></details></>:<p>Source total needed for missing hours. Existing entries can still be corrected with supporting evidence.</p>}
 {manager&&<details><summary>Saved evidence drafts ({pending.filter(x=>!draftPosted(s,x)).length} not posted)</summary>
 <p>Drafts never count as training credit. Load an actual instructor-supported activity, check the evidence, then use Approve and save confirmed rows. Posted drafts cannot be reused. Missing evidence stays pending.</p>
 {pending.length===0?<p>No saved drafts.</p>:pending.map(r=><div className="sg-line" key={r.id}><span>{r.input?.date||'Date pending'} · {r.input?.skill||'Activity pending'} · {draftPosted(s,r)?'Posted — see session history':'Pending evidence review'}</span><button type="button" disabled={busy||draftPosted(s,r)} onClick={()=>loadDraft(s,r)}>Load draft</button></div>)}
 </details>}
 {manager&&(!!v&&v.difference>0||allLogs.some((r:any)=>r.id&&['Present','Late','Left early'].includes(r.attendance)))&&<details><summary>Allocate or edit actual daily training</summary><div className="formgrid">
 <label>Action<select aria-label="Action" value={draft.replaceId||''} onChange={e=>{const original=allLogs.find((r:any)=>r.id===e.target.value);const skill=original?(historicalCategories.includes(original.skill)?original.skill:original.phase==='Classroom'?'Classroom':original.mode==='Observation'?(original.phase==='Road'?'Road observation':'Yard observation'):original.mode==='Student driving'?(original.phase==='Road'?'Public road':'Range driving'):'Range instruction'):'';write(prev=>({...prev,[s.id]:{revision:s.revision,replaceId:e.target.value,date:original?.date||'',skill,employeeId:original?.employeeId||records.find(x=>x.kind==='staff'&&x.name===original?.instructor&&x.campusIds?.includes(s.campusId))?.id||'',unitId:original?.unitId||'',start:original?.start||'',end:original?.end||'',breakMinutes:original?.breakMinutes??0,hours:original&&!original.start?original.hours:'',source:'',confirmed:false}}))}}><option value="" disabled={!v||v.difference<=0}>Allocate missing documented hours</option>{allLogs.filter((r:any)=>r.id&&['Present','Late','Left early'].includes(r.attendance)).map((r:any)=><option key={r.id} value={r.id}>Edit {r.date} · {r.phase} · {r.skill||r.mode||'Training'} · {r.hours} h</option>)}</select></label>
 <label>Activity date<input type="date" disabled={!!draft.replaceId} min={s.startDate} max={draft.replaceId?draft.date:v?.asOf} value={draft.date||''} onChange={e=>put('date',e.target.value)}/></label>
 <label>Activity<select aria-label="Activity" value={draft.skill||''} onChange={e=>put('skill',e.target.value)}><option value="">Choose</option>{historicalCategories.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Original instructor<select value={draft.employeeId||''} onChange={e=>put('employeeId',e.target.value)}><option value="">Choose</option>{records.filter(x=>x.kind==='staff'&&x.campusIds?.includes(s.campusId)&&['Instructor','Campus manager'].includes(x.accessRole)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <label>Training vehicle<select value={draft.unitId||''} onChange={e=>put('unitId',e.target.value)}><option value="">Choose for driving</option>{records.filter(x=>x.kind==='fleet'&&x.campusId===s.campusId).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 {['start','end','breakMinutes','hours'].map((key,i)=><label key={key}>{['Actual start','Actual end','Break minutes','Untimed non-driving hours'][i]}<input type={i<2?'time':'number'} min={i<2?undefined:0} step={i===3?'0.01':undefined} value={draft[key]??''} onChange={e=>put(key,e.target.value)}/></label>)}
 <label>Correction reason and original attendance/activity reference (include route and conditions for night driving)<textarea value={draft.source||''} onChange={e=>put('source',e.target.value)}/></label>
 <label><input type="checkbox" checked={!!draft.confirmed} onChange={e=>put('confirmed',e.target.checked)}/>I verified the source, times, assignment and original curriculum for {s.name}</label>
 <p className="muted">Editing preserves the original log and records a documented replacement. It never changes PoliSchool.</p><button type="button" disabled={busy} onClick={()=>saveDraft(s,draft)}>Save evidence draft</button><button type="button" onClick={()=>write(prev=>({...prev,[s.id]:undefined}))}>Clear row</button></div></details>}

<details><summary>All dated logs ({allLogs.length})</summary>{allLogs.map((r:any,i:number)=><p key={r.id||i}>{r.date} · {r.start&&r.end?r.start+'–'+r.end+' · ':''}{r.phase} · {r.skill||r.mode} · {r.hours} h · {r.instructor} {r.notes?' · '+r.notes:''}</p>)}</details>
 <p>Class targets (classroom / yard / road) {cls?[cls.theoryHours,cls.yardHours,cls.roadHours].map(n=>n??'—').join(' / '):'Check class'} · Theory average {history?.averagePercent!=null?history.averagePercent+'%':'Review'} · Evaluations {(s.evaluations||[]).length} · Verified sources {facts.map(r=>r.category).join(', ')||'None recorded'}</p>
 </details>})}{manager&&<><button disabled={busy} type="button" onClick={apply}>Approve and save confirmed rows</button><p role="status">{result}</p></>}</details>}
 <h3>PoliSchool individual attendance audit</h3><p>Compare the vendor's credited attendance against Academy OS dated training evidence. A difference is a reconciliation flag, not automatically missing training, actual driving time, proficiency or a verified category. Paper logs and instruction records must support any correction.</p><div className="tablewrap"><table><thead><tr><th>Student / cohort</th><th>PoliSchool credited / offered</th><th>Academy theory</th><th>Academy dated total (source date)</th><th>Unreconciled difference</th><th>Source and next review</th></tr></thead><tbody>{students.map(s=>{const a=snapshots.filter(x=>x.studentId===s.id&&x.campusId===s.campusId).sort((a,b)=>String(b.asOf).localeCompare(String(a.asOf))||String(b.auditedAt||'').localeCompare(String(a.auditedAt||'')))[0];const total=recordedTrainingHours(s);const comparison=sourceAttendanceSummary(s,records);return <tr key={s.id}><td><b>{s.name}</b><small>{s.cohort||'Unassigned'} · {s.status}</small></td><td>{a?(a.sourceReportedAttended!=null?round(a.sourceReportedAttended)+' / '+round(a.sourceReportedOffered)+' h displayed · ':'')+round(a.sourceAttended)+' / '+round(a.sourceOffered)+' h through cutoff':'Not compared'}</td><td>{round(instructionHours(s,'Classroom'))} h</td><td>{comparison?comparison.recordedThroughDate:round(total)} h</td><td>{comparison?comparison.difference+' h':'—'}</td><td>{a?<details><summary>{a.asOf} · paper/category review</summary><p>{a.sourceNotes||'No additional source notes.'}</p></details>:'Awaiting source snapshot'}</td></tr>})}</tbody></table></div><details><summary>Save reviewed PoliSchool source evidence</summary><p>One row per student: exact name | credited hours | offered hours | source weekly totals and notes. If vendor includes future weeks, use cutoff totals in the hours columns and append | reported=32/32 (actual displayed credited/offered totals). This does not add attendance or alter a cohort.</p><label>Source as-of date<input type="date" value={asOf} onChange={e=>{setAsOf(e.target.value);setReviewed(false)}}/></label><label>PoliSchool source rows<textarea rows={6} value={raw} onChange={e=>{setRaw(e.target.value);setReviewed(false)}} placeholder="Example Student | 120 | 128 | Verified attendance report; paper category review pending"/></label>{errors.map(e=><p className="error" key={e}>{e}</p>)}{rows.length>0&&<p>{rows.length} matched student records · {rows.map(x=>x.student.name).join(', ')}</p>}<label className="checkboxlabel"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I verified the student identities and source totals; these are not classified training hours.</label><button className="primary" type="button" disabled={busy||!reviewed||!!errors.length||!rows.length||!asOf} onClick={save}>Save source attendance snapshots</button>{message&&<p role="status">{message}</p>}</details></section>;
}
