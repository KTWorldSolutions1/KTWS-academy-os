import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {today} from '../lib/training';
import {weekDates} from '../lib/staff-scheduling';
import {fieldBlockSlots,groupedStudentProblem} from '../lib/training-dispatch';
import {publishedRotationDays,fullDayWindows} from '../lib/group-plan';
import {blockKey,checkBlockRows,groupScheduleRows,moveTrainingBlock,planTrainingBlocks,publishedWeekMessages,scheduleRoster,type StudentRosterFilter} from '../lib/training-schedule-builder';
import './training-schedule-builder.css';

type Props={records:R[];campus:R;day:string;onDay:(day:string)=>void;role:string;busy:boolean;demo:boolean;saveMany:(rows:R[])=>Promise<boolean>;onStudent:(id:string)=>void};
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const shift=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export default function TrainingScheduleBuilder({records,campus,day,onDay,role,busy,demo,saveMany,onStudent}:Props){
 const days=weekDates(day).slice(0,5),weekRecords=records.filter(r=>r.campusId===campus.id&&days.includes(r.date));
 const students=records.filter(r=>r.kind==='students'&&r.campusId===campus.id&&r.status!=='Withdrawn').sort((a,b)=>a.name.localeCompare(b.name));
 const instructors=records.filter(r=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(campus.id)&&['Instructor','Campus manager'].includes(r.accessRole));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&r.status==='Ready');
 const [dates,setDates]=useState<string[]>([day]),[start,setStart]=useState('07:00'),[mode,setMode]=useState<'repeat'|'auto'>('repeat'),[phase,setPhase]=useState<'Yard'|'Road'>('Yard');
 const [rosterFilter,setRosterFilter]=useState<StudentRosterFilter>('all'),[selected,setSelected]=useState<string[]>([]),[employeeId,setEmployee]=useState(''),[unitId,setUnit]=useState(''),[objective,setObjective]=useState('Pre-trip inspection and backing practice'),[query,setQuery]=useState(''),[cohort,setCohort]=useState('');
 const [selectionMessage,setSelectionMessage]=useState('');
 const [draft,setDraft]=useState<ReturnType<typeof planTrainingBlocks>|null>(null),[message,setMessage]=useState(''),[move,setMove]=useState<string|null>(null),[review,setReview]=useState(false);
 const [notify,setNotify]=useState(false),[channel,setChannel]=useState<'Email'|'SMS'>('SMS'),[recipients,setRecipients]=useState<string[]>([]),[sending,setSending]=useState(false),[results,setResults]=useState<Record<string,string>>({});
 const groups=groupScheduleRows(weekRecords),draftRows=weekRecords.filter(r=>r.kind==='training-assignments'&&r.status==='Planned'&&r.date>=today());
 const messages=publishedWeekMessages(weekRecords,students,records);
 const name=(id:string)=>records.find(x=>x.id===id)?.name||'Unknown';
 const dateOptions=dates.filter(d=>days.includes(d)&&d>=today());
 const selectionDate=[...dateOptions].sort()[0]||day;
 const roster=scheduleRoster(records,campus.id,selectionDate);
 const filtered=scheduleRoster(records,campus.id,selectionDate,query,rosterFilter,cohort);
 const selectedEntries=selected.map(id=>roster.find(x=>x.student.id===id)).filter((x):x is (typeof roster)[number]=>!!x);
 const supplemental=selectedEntries[0]?.returning??(rosterFilter!=='regular');
 const limit=supplemental?2:4;
 const pendingDrafts=draftRows.map(r=>({r,student:students.find(s=>s.id===r.studentId)})).map(({r,student})=>({r,student,issue:student?groupedStudentProblem(student,records,r.date):'Student record unavailable.'})).filter(x=>x.issue);
 const selectedProblems=selectedEntries.filter(x=>x.publishProblem);
 function toggleStudent(id:string){
  setSelectionMessage('');resetPreview();
  if(selected.includes(id)){setSelected(previous=>previous.filter(x=>x!==id));return;}
  const entry=roster.find(x=>x.student.id===id);if(!entry)return;
  if(entry.draftProblem){setSelectionMessage(entry.student.name+': '+entry.draftProblem+' Open the student record to review their stage or hold.');return;}
  if(selected.length&&entry.returning!==supplemental){setSelectionMessage('Returning and regular field students use separate blocks. Save or clear this group first.');return;}
  if(mode==='repeat'&&selected.length>=limit){setSelectionMessage('This block holds '+limit+' students. Save it, remove a student, or use Auto-schedule for a larger group.');return;}
  setSelected(previous=>[...previous,id]);
 }
 function selectShown(){
  const available=filtered.filter(x=>!x.draftProblem&&!selected.includes(x.student.id));
  const group=selected.length?supplemental:available[0]?.returning;
  const compatible=available.filter(x=>x.returning===group);
  const capacity=mode==='repeat'?Math.max(0,(group?2:4)-selected.length):compatible.length;
  const additions=compatible.slice(0,capacity).map(x=>x.student.id);
  setSelected(previous=>[...previous,...additions]);resetPreview();
  setSelectionMessage(additions.length?'Added '+additions.length+' student(s). Other roster types use a separate block.':'No additional matching students fit this block. Try a different search, clear the group or use Auto-schedule.');
 }
 const slots=[...new Set(days.flatMap(d=>fieldBlockSlots(records,campus.id,d).map(s=>s.start)))].sort();
 const closed=(date:string)=>records.some(r=>r.kind==='closures'&&r.campusId===campus.id&&r.status==='Confirmed'&&r.startDate<=date&&date<=r.endDate);
 const legacy=publishedRotationDays(records).filter(r=>r.campusId===campus.id&&days.includes(r.date));
 const canWrite=!demo&&!busy&&!sending;
 function resetPreview(){setDraft(null);setReview(false);setNotify(false);}
 function changeWeek(next:string){onDay(next);setDates([next]);setMove(null);resetPreview();}
 function pickCell(date:string,time:string){
  if(move){void relocate(move,date,time);return;}
  onDay(date);setDates([date]);setStart(time);setMode('repeat');resetPreview();setMessage('Selected '+fmt(date)+' at '+time+'. Choose students and resources below.');
  document.getElementById('training-block-editor')?.scrollIntoView({block:'nearest'});
 }
 function preview(){
  setMessage('');setReview(false);setNotify(false);
  setDraft(planTrainingBlocks({campusId:campus.id,dates:dateOptions,studentIds:selected,employeeId,unitId,phase,objective,supplemental,start:mode==='repeat'?start:undefined,maxStudents:supplemental?2:4,mode},records,role,today()));
 }
 async function saveDraft(){
  if(!draft?.rows.length||!canWrite)return;
  const issue=checkBlockRows(draft.rows,records,role,today());
  if(issue){setMessage(issue);return;}
  if(draft.issues.length&&!window.confirm('Some requested assignments could not be scheduled. Save only the displayed draft blocks?'))return;
  if(await saveMany(draft.rows)){setMessage('Saved '+groupScheduleRows(draft.rows).length+' training blocks as drafts. Publish when ready.');setDraft(null);setSelected([]);}
  else setMessage('Draft save failed. Review the workspace warning and reload.');
 }
 async function relocate(key:string,date:string,time:string){
  const group=groups.find(g=>blockKey(g[0])===key);
  if(!group||!canWrite)return;
  if(group.some(r=>r.status==='Confirmed')&&!window.confirm('Cancel the published block and create a replacement draft for all its students? You must publish the replacement and notify students.'))return;
  const result=moveTrainingBlock(group,date,time,records,role,today());
  if(result.error){setMessage(result.error);return;}
  if(await saveMany(result.rows)){setMove(null);resetPreview();setMessage('Block moved. Publish any replacement drafts before students report.');}
  else setMessage('Move failed. Reload the week before trying again.');
 }
 async function cancel(group:R[]){
  if(!canWrite||group.some(r=>!['Planned','Confirmed'].includes(r.status))||!window.confirm('Cancel this block for '+group.length+' students? Existing instruction and attendance records will not change.'))return;
  if(await saveMany(group.map(r=>({...r,status:'Cancelled'})))){resetPreview();setMessage('Block cancelled. Notify affected students if it was previously published.');}
  else setMessage('Cancellation failed. Refresh and retry.');
 }
 async function publish(){
  if(!canWrite||!draftRows.length||draftRows.length>60)return;
  const confirmed=draftRows.map(r=>({...r,status:'Confirmed'}));
  const issue=checkBlockRows(confirmed,records,role,today());if(issue){setMessage(issue);return;}
  if(await saveMany(confirmed)){setReview(false);setMessage('Published internally. Updated student schedules are visible in their portals; no attendance or messages were created.');}
  else setMessage('Publication failed. Reload and review the current drafts.');
 }
 async function send(){
  if(!canWrite||!recipients.length||recipients.length>25||!window.confirm('Send the displayed individual '+channel+' schedules to '+recipients.length+' selected students? Consent and provider availability are checked by Academy OS.'))return;
  setSending(true);setResults({});
  try{
   for(const m of messages.filter(x=>recipients.includes(x.studentId))){
    let result='Outcome unknown — check message history before retrying.';
    try{
     const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(campus.id+'|'+m.studentId+'|'+channel+'|'+m.body));
     const id='schedule-'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
     const res=await fetch('/api/communications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,studentId:m.studentId,channel,subject:'Your Academy training schedule',body:m.body,confirmSend:true})});
     const data=await res.json();result=res.ok?(data.record?.status||'Review message history'):data.error||'Send unavailable';
    }catch{}
    setResults(previous=>({...previous,[m.studentId]:result}));
   }
  }finally{setSending(false);}
 }
 const controlsLocked=busy||sending;
 return <section className="panel schedule-builder">
  <div className="sectionhead"><div><h2>Truck assignment builder</h2><p className="muted">Select a block to schedule students together. Search every student at this campus. Reserve eligible field students in draft blocks; verified permit/medical evidence is required before publishing or training.</p></div></div>
  <div className="schedule-toolbar"><button disabled={controlsLocked} onClick={()=>changeWeek(shift(days[0],-7))}>Previous week</button><b>{fmt(days[0])} – {fmt(days[4])}</b><button disabled={controlsLocked} onClick={()=>changeWeek(shift(days[0],7))}>Next week</button><button disabled={controlsLocked} onClick={()=>changeWeek(today())}>This week</button></div>
  {message&&<p className="notice" role="status">{message}</p>}
  {move&&<p className="notice">Choose another available time cell to move the block. <button onClick={()=>setMove(null)}>Cancel move</button></p>}
  <div className="schedule-board-scroll"><div className="schedule-board" style={{gridTemplateColumns:'100px repeat(5,minmax(165px,1fr))'}}>
   <div className="schedule-time">Training</div>{days.map(d=><b className="schedule-day" key={d}>{fmt(d)}{closed(d)?' · Closed':''}</b>)}
   <div className="schedule-time">Full day</div>{days.map(d=>{
    const roster=legacy.find(r=>r.date===d);const [am,pm]=fullDayWindows(records,campus.id,d);
    return <div className="schedule-cell" key={'regular'+d}>{roster?.fullDay?.length?<><b>{am[0]}–{pm[1]}</b><small>Lunch {am[1]}–{pm[0]}</small>{roster.fullDay.map((id:string)=><small key={id}>{name(id)}</small>)}</>:<small>No published full-day roster</small>}</div>;
   })}
   {slots.flatMap(time=>[<div className="schedule-time" key={time}>{time}–{String(+time.slice(0,2)+2).padStart(2,'0')}:00</div>,...days.map(date=>{
    const allowed=fieldBlockSlots(records,campus.id,date).some(s=>s.start===time)&&date>=today()&&!closed(date);
    const list=groups.filter(g=>g[0].date===date&&g[0].start===time);
    const old=legacy.find(r=>r.date===date)?.blocks?.filter((b:any)=>b.start===time)||[];
    return <div key={date+time} className={'schedule-cell '+(!allowed?'schedule-unavailable':'')} onDragOver={e=>{if(allowed)e.preventDefault();}} onDrop={e=>{e.preventDefault();const key=e.dataTransfer.getData('text/plain');if(allowed&&key)void relocate(key,date,time);}}>
     {old.map((b:any,i:number)=><div className="schedule-block legacy" key={i}><b>Published group</b><small>{b.conditional?'Conditional':b.confirmationPending?'Confirmation pending':'Supplemental'}</small>{b.studentIds.map((id:string)=><small key={id}>{name(id)}</small>)}</div>)}
     {list.map(g=><div className={'schedule-block '+g[0].phase.toLowerCase()} key={blockKey(g[0])} draggable={canWrite&&!!g[0].trainingGroupId&&g.every(r=>['Planned','Confirmed'].includes(r.status))} onDragStart={e=>e.dataTransfer.setData('text/plain',blockKey(g[0]))}>
      <b>{g[0].phase} · {g[0].supplemental?'Returning':'Regular'}</b><small>{name(g[0].employeeId)} · {name(g[0].unitId)}</small>{g.map(r=><small key={r.id}>{name(r.studentId)} · {r.status}{pendingDrafts.some(x=>x.r.id===r.id)?' · Clearance pending':''}</small>)}
      {canWrite&&g.every(r=>['Planned','Confirmed'].includes(r.status))&&!!g[0].trainingGroupId&&<div className="schedule-block-actions"><button onClick={()=>setMove(blockKey(g[0]))}>Move</button><button onClick={()=>void cancel(g)}>Cancel</button></div>}
     </div>)}
     {allowed&&<button className="schedule-add" disabled={controlsLocked} onClick={()=>pickCell(date,time)}>{move?'Move here':'+ Add block'}</button>}
    </div>;
   })])}
  </div></div>
  <div id="training-block-editor" className="schedule-editor">
   <h3>Create training blocks</h3>
   <div className="schedule-toolbar"><button className={mode==='repeat'?'primary':''} onClick={()=>{setMode('repeat');resetPreview();}}>Manual / repeat</button><button className={mode==='auto'?'primary':''} onClick={()=>{setMode('auto');resetPreview();}}>Auto-schedule</button></div>
   <p className="muted">{mode==='auto'?'Assign each selected student once across the chosen days and available resources.':'Repeat the same selected group and time on each checked day.'}</p>
   <fieldset disabled={controlsLocked}><legend>Training days</legend><div className="schedule-toolbar">{days.map(d=><label key={d}><input type="checkbox" disabled={d<today()||closed(d)} checked={dateOptions.includes(d)} onChange={e=>{setDates(e.target.checked?[...dateOptions,d]:dateOptions.filter(x=>x!==d));resetPreview();}}/>{fmt(d)}</label>)}<button type="button" onClick={()=>{setDates(days.filter(d=>d>=today()&&!closed(d)));resetPreview();}}>All available days</button></div></fieldset>
   <div className="formgrid">
    <label>Training area<select value={phase} onChange={e=>{const p=e.target.value as 'Yard'|'Road';setPhase(p);setObjective(p==='Yard'?'Pre-trip inspection and backing practice':'Road driving and observation');resetPreview();}}><option>Yard</option><option>Road</option></select></label>
    <label>Show students<select value={rosterFilter} onChange={e=>{setRosterFilter(e.target.value as StudentRosterFilter);setCohort('');}}><option value="all">All campus students</option><option value="returning">Returning graduates</option><option value="regular">Regular field students</option></select></label>
    <label>Instructor<select value={employeeId} onChange={e=>{setEmployee(e.target.value);resetPreview();}}><option value="">Any available instructor</option>{instructors.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Truck<select value={unitId} onChange={e=>{setUnit(e.target.value);resetPreview();}}><option value="">Any ready truck</option>{trucks.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    {mode==='repeat'&&<label>Block start<select value={start} onChange={e=>{setStart(e.target.value);resetPreview();}}>{slots.map(t=><option key={t}>{t}</option>)}</select></label>}
    <label>Cohort<select value={cohort} onChange={e=>setCohort(e.target.value)}><option value="">All cohorts</option>{[...new Set(roster.map(r=>r.cohort).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label>
   </div>
   <label>Training goal<input value={objective} maxLength={500} onChange={e=>{setObjective(e.target.value);resetPreview();}}/></label>
   <div className="schedule-toolbar schedule-search"><label>Find a student<input type="search" aria-label="Search students" value={query} placeholder="Name, student ID, or cohort" onChange={e=>setQuery(e.target.value)}/></label>{query&&<button type="button" onClick={()=>setQuery('')}>Clear search</button>}</div>
   <small className="muted">{query.trim()?'Searching all campus students, regardless of roster or cohort filters.':'Choose a student by clicking anywhere on their card. Returning and regular students are scheduled separately.'} · {filtered.length} found</small>
   <div className="schedule-toolbar"><button type="button" disabled={controlsLocked} onClick={selectShown}>Add matching students</button><button type="button" disabled={controlsLocked||!selected.length} onClick={()=>{setSelected([]);setSelectionMessage('');resetPreview();}}>Clear selection</button><b>{selected.length} selected{selected.length?' · '+(supplemental?'Returning':'Regular')+(mode==='repeat'?' · max '+limit:''):''}</b></div>
   {!!selectedEntries.length&&<div className="schedule-selection" aria-label="Selected students">{selectedEntries.map(x=><button type="button" key={x.student.id} disabled={controlsLocked} onClick={()=>toggleStudent(x.student.id)} aria-label={'Remove '+x.student.name}>{x.student.name} ×</button>)}</div>}
   {selectionMessage&&<p className="notice" role="status">{selectionMessage}</p>}
   <div className="schedule-roster">{filtered.map(x=>{const s=x.student,chosen=selected.includes(s.id);return <div className={'schedule-student '+(chosen?'is-selected':'')} key={s.id}>
    <button type="button" className="schedule-student-button" disabled={controlsLocked} aria-pressed={chosen} aria-label={(chosen?'Remove ':'Add ')+s.name} onClick={()=>toggleStudent(s.id)}>
     <span className="schedule-student-mark" aria-hidden="true">{chosen?'✓':'+'}</span><span><b>{s.name}</b><small>{[s.studentNumber,x.cohort,s.status,x.returning?'Returning':null].filter(Boolean).join(' · ')}</small><small className={x.draftProblem||x.publishProblem?'schedule-clearance':'muted'}>{x.draftProblem|| (x.publishProblem?'Draft only · '+x.publishProblem:'Ready for planning')}</small></span>
    </button>{(x.draftProblem||x.publishProblem)&&<button type="button" className="schedule-student-review" onClick={()=>onStudent(s.id)}>Review record</button>}
   </div>;})}{!filtered.length&&<p>No matching students at this campus. Try a name, student ID or another cohort.</p>}</div>
   {!!selectedProblems.length&&<p className="notice">{selectedProblems.length} selected student(s) need clearance review. You can save a draft reservation, but cannot publish it or start training until cleared.</p>}
   <button className="primary" disabled={!selected.length||!dateOptions.length||controlsLocked} onClick={preview}>Generate preview</button>
   {draft&&<div className="schedule-review"><h3>{groupScheduleRows(draft.rows).length} draft blocks · {draft.rows.length} student assignments</h3>
    {groupScheduleRows(draft.rows).map(g=><p key={blockKey(g[0])}>{fmt(g[0].date)} {g[0].start}–{g[0].end} · {g.map(r=>name(r.studentId)).join(', ')} · {name(g[0].employeeId)} / {name(g[0].unitId)}</p>)}
    {draft.issues.map((issue,i)=><p className="error" key={i}>{issue}</p>)}{!!draft.unscheduled.length&&<p>Unscheduled: {draft.unscheduled.map(name).join(', ')}</p>}
    {!!draft.rows.filter(r=>{const s=students.find(x=>x.id===r.studentId);return s&&groupedStudentProblem(s,records,r.date);}).length&&<p className="notice">Clearance pending: these reservations stay as internal drafts until student documents are verified.</p>}
    <button className="primary" disabled={!draft.rows.length||!canWrite} onClick={()=>void saveDraft()}>Save displayed drafts</button>
   </div>}
  </div>
  <div className="schedule-editor">
   <h3>Review and publish</h3><p>{draftRows.length} draft student assignments this week.</p>{!!pendingDrafts.length&&<div className="notice"><b>Clearance pending — publication blocked</b>{pendingDrafts.map(({r,student,issue})=><p key={r.id}>{student?.name||name(r.studentId)} · {fmt(r.date)}: {issue} {student&&<button type="button" onClick={()=>onStudent(student.id)}>Review record</button>}</p>)}</div>}
   {!review?<button disabled={!draftRows.length||!canWrite||draftRows.length>60} onClick={()=>setReview(true)}>Review weekly drafts</button>:<div className="schedule-review">{groupScheduleRows(draftRows).map(g=><p key={blockKey(g[0])}>{fmt(g[0].date)} · {g[0].start}–{g[0].end} · {g.map(r=>name(r.studentId)).join(', ')} · {name(g[0].employeeId)} / {name(g[0].unitId)}</p>)}<p>No attendance or actual instruction hours will be recorded.</p><button className="primary" disabled={!canWrite||!!pendingDrafts.length} onClick={()=>void publish()}>Publish reviewed week</button><button onClick={()=>setReview(false)}>Back</button></div>}
   {draftRows.length>60&&<p>More than 60 drafts; use the daily publication review below.</p>}
   <button disabled={!messages.length||!canWrite} onClick={()=>{setNotify(!notify);setRecipients(messages.slice(0,25).map(m=>m.studentId));setResults({});}}>Review student notifications</button>
   {notify&&<div className="schedule-review"><p>These messages contain each student's own confirmed lessons only. Review consent, dates and any cancelled or replaced lessons before sending. Send no more than 25 students at a time.</p><label>Channel<select disabled={sending} value={channel} onChange={e=>{setChannel(e.target.value as 'SMS'|'Email');setResults({});}}><option>SMS</option><option>Email</option></select></label>
    {messages.map(m=><details key={m.studentId}><summary><label><input type="checkbox" disabled={sending} checked={recipients.includes(m.studentId)} onChange={e=>setRecipients(e.target.checked?[...recipients,m.studentId]:recipients.filter(id=>id!==m.studentId))}/>{m.name} {results[m.studentId]?' · '+results[m.studentId]:''}</label></summary><p style={{whiteSpace:'pre-wrap'}}>{m.body}</p><button onClick={()=>void navigator.clipboard.writeText(m.body)}>Copy message</button></details>)}
    <button className="primary" disabled={!canWrite||!recipients.length||recipients.length>25} onClick={()=>void send()}>{sending?'Sending…':'Send reviewed schedules'}</button>
   </div>}
  </div>
  {demo&&<p className="notice">Practice only — saving, publishing and sending are disabled.</p>}
 </section>;
}
