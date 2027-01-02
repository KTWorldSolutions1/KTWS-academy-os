import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {today} from '../lib/training';
import {weekDates} from '../lib/staff-scheduling';
import {fieldBlockSlots,groupedStudentProblem} from '../lib/training-dispatch';
import {returningStudent} from '../lib/returning-training';
import {publishedRotationDays,fullDayWindows} from '../lib/group-plan';
import {blockKey,checkBlockRows,groupScheduleRows,moveTrainingBlock,planTrainingBlocks,publishedWeekMessages} from '../lib/training-schedule-builder';
import './training-schedule-builder.css';

type Props={records:R[];campus:R;day:string;onDay:(day:string)=>void;role:string;busy:boolean;demo:boolean;saveMany:(rows:R[])=>Promise<boolean>};
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const shift=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export default function TrainingScheduleBuilder({records,campus,day,onDay,role,busy,demo,saveMany}:Props){
 const days=weekDates(day).slice(0,5),weekRecords=records.filter(r=>r.campusId===campus.id&&days.includes(r.date));
 const students=records.filter(r=>r.kind==='students'&&r.campusId===campus.id&&r.status!=='Withdrawn').sort((a,b)=>a.name.localeCompare(b.name));
 const instructors=records.filter(r=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(campus.id)&&['Instructor','Campus manager'].includes(r.accessRole));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&r.status==='Ready');
 const [dates,setDates]=useState<string[]>([day]),[start,setStart]=useState('07:00'),[mode,setMode]=useState<'repeat'|'auto'>('repeat'),[phase,setPhase]=useState<'Yard'|'Road'>('Yard');
 const [supplemental,setSupplemental]=useState(true),[selected,setSelected]=useState<string[]>([]),[employeeId,setEmployee]=useState(''),[unitId,setUnit]=useState(''),[objective,setObjective]=useState('Pre-trip inspection and backing practice'),[query,setQuery]=useState(''),[cohort,setCohort]=useState('');
 const [draft,setDraft]=useState<ReturnType<typeof planTrainingBlocks>|null>(null),[message,setMessage]=useState(''),[move,setMove]=useState<string|null>(null),[review,setReview]=useState(false);
 const [notify,setNotify]=useState(false),[channel,setChannel]=useState<'Email'|'SMS'>('SMS'),[recipients,setRecipients]=useState<string[]>([]),[sending,setSending]=useState(false),[results,setResults]=useState<Record<string,string>>({});
 const groups=groupScheduleRows(weekRecords),draftRows=weekRecords.filter(r=>r.kind==='training-assignments'&&r.status==='Planned'&&r.date>=today());
 const messages=publishedWeekMessages(weekRecords,students);
 const name=(id:string)=>records.find(x=>x.id===id)?.name||'Unknown';
 const dateOptions=dates.filter(d=>days.includes(d)&&d>=today());
 const roster=students.filter(s=>returningStudent(s,records,day)===supplemental&&(supplemental||['Yard','Road'].includes(s.status)));
 const filtered=roster.filter(s=>(!cohort||s.cohort===cohort)&&[s.name,s.studentNumber,s.cohort].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase())));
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
  <div className="sectionhead"><div><h2>Training Schedule Builder</h2><p className="muted">Select a block to schedule students together. Shared field blocks require verified student permit/medical evidence and a reviewed instructor license.</p></div></div>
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
      <b>{g[0].phase} · {g[0].supplemental?'Returning':'Regular'}</b><small>{name(g[0].employeeId)} · {name(g[0].unitId)}</small>{g.map(r=><small key={r.id}>{name(r.studentId)} · {r.status}</small>)}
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
    <label>Roster<select value={supplemental?'returning':'regular'} onChange={e=>{setSupplemental(e.target.value==='returning');setSelected([]);setCohort('');resetPreview();}}><option value="returning">Returning graduates · max 2</option><option value="regular">Regular field students · max 4</option></select></label>
    <label>Instructor<select value={employeeId} onChange={e=>{setEmployee(e.target.value);resetPreview();}}><option value="">Any available instructor</option>{instructors.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Truck<select value={unitId} onChange={e=>{setUnit(e.target.value);resetPreview();}}><option value="">Any ready truck</option>{trucks.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    {mode==='repeat'&&<label>Block start<select value={start} onChange={e=>{setStart(e.target.value);resetPreview();}}>{slots.map(t=><option key={t}>{t}</option>)}</select></label>}
    <label>Cohort<select value={cohort} onChange={e=>setCohort(e.target.value)}><option value="">All cohorts</option>{[...new Set(roster.map(r=>String(r.cohort||'')).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label>
   </div>
   <label>Training goal<input value={objective} maxLength={500} onChange={e=>{setObjective(e.target.value);resetPreview();}}/></label>
   <div className="schedule-toolbar"><input value={query} placeholder="Search students" onChange={e=>setQuery(e.target.value)}/><button onClick={()=>{setSelected(filtered.filter(s=>!groupedStudentProblem(s,records,day)).map(s=>s.id));resetPreview();}}>Select eligible shown</button><button onClick={()=>{setSelected([]);resetPreview();}}>Clear</button><b>{selected.length} selected</b></div>
   <div className="schedule-roster">{filtered.map(s=>{const issue=groupedStudentProblem(s,records,day);return <label key={s.id}><input type="checkbox" disabled={!!issue||controlsLocked} checked={selected.includes(s.id)} onChange={e=>{setSelected(e.target.checked?[...selected,s.id]:selected.filter(id=>id!==s.id));resetPreview();}}/><span><b>{s.name}</b><small>{issue||s.cohort||s.status}</small></span></label>;})}{!filtered.length&&<p>No matching students.</p>}</div>
   <button className="primary" disabled={!selected.length||!dateOptions.length||controlsLocked} onClick={preview}>Generate preview</button>
   {draft&&<div className="schedule-review"><h3>{groupScheduleRows(draft.rows).length} draft blocks · {draft.rows.length} student assignments</h3>
    {groupScheduleRows(draft.rows).map(g=><p key={blockKey(g[0])}>{fmt(g[0].date)} {g[0].start}–{g[0].end} · {g.map(r=>name(r.studentId)).join(', ')} · {name(g[0].employeeId)} / {name(g[0].unitId)}</p>)}
    {draft.issues.map((issue,i)=><p className="error" key={i}>{issue}</p>)}{!!draft.unscheduled.length&&<p>Unscheduled: {draft.unscheduled.map(name).join(', ')}</p>}
    <button className="primary" disabled={!draft.rows.length||!canWrite} onClick={()=>void saveDraft()}>Save displayed drafts</button>
   </div>}
  </div>
  <div className="schedule-editor">
   <h3>Review and publish</h3><p>{draftRows.length} draft student assignments this week.</p>
   {!review?<button disabled={!draftRows.length||!canWrite||draftRows.length>60} onClick={()=>setReview(true)}>Review weekly drafts</button>:<div className="schedule-review">{groupScheduleRows(draftRows).map(g=><p key={blockKey(g[0])}>{fmt(g[0].date)} · {g[0].start}–{g[0].end} · {g.map(r=>name(r.studentId)).join(', ')} · {name(g[0].employeeId)} / {name(g[0].unitId)}</p>)}<p>No attendance or actual instruction hours will be recorded.</p><button className="primary" disabled={!canWrite} onClick={()=>void publish()}>Publish reviewed week</button><button onClick={()=>setReview(false)}>Back</button></div>}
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
