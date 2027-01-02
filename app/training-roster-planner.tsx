import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {today} from '../lib/training';
import {weekDates} from '../lib/staff-scheduling';
import {fullDayWindows} from '../lib/group-plan';
import {campusClosedFor} from '../lib/school-closure';
import {fieldBlockSlots} from '../lib/training-dispatch';
import {scheduleRoster} from '../lib/training-schedule-builder';
import {rosterDay,rosterDraftRow,rosterDraftProblem,rosterStudentProblem,rosterPublishRow,rosterPublicationProblem} from '../lib/rotation-roster';
import './training-schedule-builder.css';

type Props={records:R[];campus:R;day:string;onDay:(d:string)=>void;busy:boolean;demo:boolean;saveMany:(rows:R[])=>Promise<boolean>;saveError?:string;onStudent:(id:string)=>void};
const fmt=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const shift=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export default function TrainingRosterPlanner({records,campus,day,onDay,busy,demo,saveMany,saveError,onStudent}:Props){
 const current=today(),currentWeek=weekDates(day).slice(0,5);
 const anchor=day>=current&&!currentWeek.some(d=>d>=current)?shift(currentWeek[0],7):day;
 const [target,setTarget]=useState<string|null>(null),[slot,setSlot]=useState<string>('full'),[selected,setSelected]=useState<string[]>([]),[dates,setDates]=useState<string[]>([]),[query,setQuery]=useState(''),[message,setMessage]=useState(''),[failure,setFailure]=useState(false),[review,setReview]=useState(false),[reason,setReason]=useState('');
 const days=weekDates(anchor).slice(0,5),slots=[...new Set(days.flatMap(d=>fieldBlockSlots(records,campus.id,d).map(s=>s.start)))].sort();
 const model=days.map(date=>({date,...rosterDay(records,campus.id,date)})),available=(d:string)=>d>=current&&!campusClosedFor(records,campus.id,d),name=(id:string)=>records.find(r=>r.kind==='students'&&r.id===id)?.name||'Unavailable student';
 const locked=busy||demo;
 const roster=target?scheduleRoster(records,campus.id,target,query):[];
 const returning=slot!=='full';
 const draftDays=model.filter(d=>d.active&&available(d.date));
 const publishRows=draftDays.map(d=>rosterPublishRow(records,d.active!,reason||'Updated reporting schedule'));
 const publishIssues=publishRows.map(row=>({date:row.date,error:rosterPublicationProblem(row,records.find(r=>r.id===row.id),records,current)})).filter(r=>r.error);
 function pick(date:string,start:string){
  const d=rosterDay(records,campus.id,date);const block=d.blocks.find(b=>b.start===start);
  onDay(date);setTarget(date);setSlot(start);setSelected(start==='full'?[...d.fullDay]:[...(block?.studentIds||[])]);setDates([date]);setQuery('');setMessage('');setFailure(false);setReview(false);
  requestAnimationFrame(()=>document.getElementById('reporting-roster-editor')?.scrollIntoView({block:'nearest'}));
 }
 function changeWeek(d:string){onDay(d);setTarget(null);setReview(false);setMessage('');setFailure(false);}
 function toggle(id:string){
  if(selected.includes(id)){setSelected(old=>old.filter(x=>x!==id));setMessage('');return;}
  const entry=roster.find(x=>x.student.id===id);if(!entry||!target)return;
  const issue=rosterStudentProblem(entry.student,records,target,returning);
  if(issue){setMessage(entry.student.name+': '+issue);return;}
  if(returning&&selected.length>=2){setMessage('Choose up to two returning students per two-hour block. Full-day rosters have no four-student limit.');return;}
  setSelected(old=>[...old,id]);setMessage('');
 }
 function addShown(){
  if(!target)return;
  const ids=roster.filter(x=>!selected.includes(x.student.id)&&!rosterStudentProblem(x.student,records,target,returning)).map(x=>x.student.id);
  setSelected(old=>[...old,...ids.slice(0,returning?Math.max(0,2-old.length):ids.length)]);setMessage('');
 }
 async function save(){
  if(!target||!dates.length||locked)return;setFailure(false);setMessage('');
  const rows:R[]=[];
  for(const date of dates){
   const d=rosterDay(records,campus.id,date);
   let fullDay=d.fullDay,blocks=d.blocks;
   if(slot==='full')fullDay=selected;
   else{
    const time=fieldBlockSlots(records,campus.id,date).find(t=>t.start===slot);
    if(!time){setMessage(fmt(date)+': choose a two-hour block outside lunch.');return;}
    const prior=d.blocks.find(b=>b.start===slot);
    blocks=[...d.blocks.filter(b=>b.start!==slot),...(selected.length?[prior&&JSON.stringify(prior.studentIds)===JSON.stringify(selected)?prior:{...time,studentIds:selected}]:[])].sort((a,b)=>a.start.localeCompare(b.start));
   }
   const row=rosterDraftRow(records,campus.id,date,fullDay,blocks);
   const issue=rosterDraftProblem(row,d.saved,records,current);if(issue){setMessage(fmt(date)+': '+issue);return;}rows.push(row);
  }
  if(dates.length>1&&!window.confirm('Replace this roster or time slot on '+dates.length+' selected dates? Other roster entries will stay unchanged.'))return;
  if(await saveMany(rows)){setMessage('Saved '+rows.length+' schedule draft'+(rows.length===1?'':'s')+'. No truck or instructor assignment needed.');setTarget(null);setSelected([]);}
  else{setFailure(true);setMessage('Schedule save failed. Your selection is still here.');}
 }
 async function publish(){
  if(locked||!publishRows.length)return;setFailure(false);
  const errors=publishIssues;if(errors.length){setMessage(errors.map(e=>fmt(e.date)+': '+e.error).join(' / '));return;}
  if(await saveMany(publishRows)){setMessage('Published '+publishRows.length+' reporting roster'+(publishRows.length===1?'':'s')+'. No attendance, driving hours or messages were created.');setReview(false);}
  else{setFailure(true);setMessage('Publication failed. Your saved drafts are retained.');}
 }
 return <section className="panel reporting-roster-planner schedule-builder" aria-label="Campus reporting schedule">
  <div className="sectionhead"><div><h2>Training Schedule</h2><p className="muted">Regular students report for the full day. Use two-hour blocks only for returning / supplemental students. Assign trucks and instructors separately.</p></div></div>
  <div className="schedule-toolbar"><button type="button" disabled={busy} onClick={()=>changeWeek(shift(days[0],-7))}>Previous week</button><b>{fmt(days[0])} – {fmt(days[4])}</b><button type="button" disabled={busy} onClick={()=>changeWeek(shift(days[0],7))}>Next week</button><button type="button" disabled={busy} onClick={()=>changeWeek(weekDates(current).slice(0,5).some(d=>d>=current)?current:shift(weekDates(current)[0],7))}>Current training week</button></div>
  {message&&<p className={failure?'error':'notice'} role="status">{message}{failure&&saveError?' '+saveError:''}</p>}
  <div className="schedule-board-scroll"><div className="schedule-board" style={{gridTemplateColumns:'115px repeat(5,minmax(155px,1fr))'}}>
   <div className="schedule-time">Reporting</div>{model.map(d=><b className="schedule-day" key={d.date}>{fmt(d.date)}{campusClosedFor(records,campus.id,d.date)?' · Closed':''}</b>)}
   <div className="schedule-time"><b>Full day</b><small>Regular students</small></div>{model.map(d=>{const [am,pm]=fullDayWindows(records,campus.id,d.date);return <div key={'full'+d.date} className="schedule-cell"><b>{am[0]}–{pm[1]}</b><small>Lunch {am[1]}–{pm[0]} · {d.active?'Draft':d.prior?'Published':'Not scheduled'}</small>{d.fullDay.map(id=><small key={id}>{name(id)}</small>)}{available(d.date)&&<button type="button" className="schedule-add" disabled={locked} onClick={()=>pick(d.date,'full')}>{d.fullDay.length?'Edit full-day roster':'+ Full-day roster'}</button>}</div>})}
   {slots.flatMap(start=>[<div className="schedule-time" key={start}>{start}–{String(+start.slice(0,2)+2).padStart(2,'0')}:00</div>,...model.map(d=>{const block=d.blocks.find(b=>b.start===start),ok=fieldBlockSlots(records,campus.id,d.date).some(t=>t.start===start);return <div className="schedule-cell" key={d.date+start}>{block&&<><small>{d.active?'Draft':block.conditional?'Conditional':block.confirmationPending?'Confirmation pending':'Published'}</small>{block.studentIds.map(id=><small key={id}>{name(id)}</small>)}</>}{ok&&available(d.date)&&<button type="button" className="schedule-add" disabled={locked} onClick={()=>pick(d.date,start)}>{block?'Edit training block':'+ Training block'}</button>}</div>})])}
  </div></div>
  {target&&<div id="reporting-roster-editor" className="schedule-editor">
   <div className="sectionhead"><div><h3>{returning?'Two-hour training block · '+slot:'Full-day roster'}</h3><p className="muted">{fmt(target)} · {returning?'Returning students · up to two':'Regular field students · no roster-size restriction'}</p></div><button type="button" disabled={busy} onClick={()=>setTarget(null)}>Close</button></div>
   <fieldset disabled={locked}><legend>Dates to save</legend><div className="schedule-toolbar">{days.map(d=><label key={d}><input type="checkbox" disabled={!available(d)||returning&&!fieldBlockSlots(records,campus.id,d).some(s=>s.start===slot)} checked={dates.includes(d)} onChange={e=>setDates(old=>e.target.checked?[...old,d]:old.filter(x=>x!==d))}/>{fmt(d)}</label>)}<button type="button" onClick={()=>setDates(days.filter(d=>available(d)&&(!returning||fieldBlockSlots(records,campus.id,d).some(s=>s.start===slot))))}>All available days</button></div></fieldset>
   <div className="schedule-toolbar schedule-search"><label>Find a student<input aria-label="Find roster student" type="search" value={query} placeholder="Name, student ID, or cohort" onChange={e=>setQuery(e.target.value)}/></label><button type="button" disabled={locked} onClick={addShown}>Add eligible shown</button><button type="button" disabled={locked} onClick={()=>setSelected([])}>Clear selection</button><b>{selected.length} selected</b></div>
   <div className="schedule-selection" aria-label="Selected roster students">{selected.map(id=><button key={id} type="button" disabled={locked} onClick={()=>setSelected(old=>old.filter(x=>x!==id))} aria-label={'Remove selected '+name(id)}>{name(id)} ×</button>)}</div>
   <div className="schedule-roster">{roster.map(x=>{const id=x.student.id,chosen=selected.includes(id),problem=rosterStudentProblem(x.student,records,target,returning),clearance=problem||rosterStudentProblem(x.student,records,target,returning,true);if(!query.trim()&&!chosen&&x.returning!==returning)return null;return <div className={'schedule-student '+(chosen?'is-selected':'')} key={id}><button type="button" disabled={locked} aria-pressed={chosen} aria-label={(chosen?'Remove ':'Add ')+x.student.name+' to roster'} className="schedule-student-button" onClick={()=>toggle(id)}><span className="schedule-student-mark" aria-hidden="true">{chosen?'✓':'+'}</span><span><b>{x.student.name}</b><small>{[x.student.studentNumber,x.cohort,x.student.status].filter(Boolean).join(' · ')}</small><small>{problem|| (clearance?'Draft allowed · '+clearance:'Ready to plan')}</small></span></button>{clearance&&<button type="button" className="schedule-student-review" onClick={()=>onStudent(id)}>Review record</button>}</div>})}</div>
   {message&&<p className={failure?'error':'notice'} role="status">{message}{failure&&saveError?' '+saveError:''}</p>}
   <p className="muted">Save the roster as a draft with no truck or instructor required. Selected dates replace this roster or slot only.</p>
   <button type="button" className="primary" disabled={locked||!dates.length} onClick={()=>void save()}>Save schedule draft</button>
  </div>}
  <div className="schedule-editor"><h3>Publish reporting schedule</h3><p>{draftDays.length} saved draft day(s). Publishing requires cleared students; it does not assign a truck or record hours.</p>
   {publishIssues.map(x=><p key={x.date} className="notice">{fmt(x.date)} · {x.error}</p>)}
   {!review?<button type="button" disabled={locked||!draftDays.length} onClick={()=>{setReview(true);setMessage('');setFailure(false);}}>Review saved schedule</button>:<div className="schedule-review">
    {draftDays.map(d=><div key={d.date}><b>{fmt(d.date)}</b><p>Full day: {d.fullDay.map(name).join(', ')||'None'}</p>{d.blocks.map(b=><p key={b.start}>{b.start}–{b.end}: {b.studentIds.map(name).join(', ')}</p>)}</div>)}
    {draftDays.some(d=>d.prior)&&<label>Revision reason<input value={reason} onChange={e=>setReason(e.target.value)} placeholder="Updated reporting schedule"/></label>}
    <button className="primary" type="button" disabled={locked||!!publishIssues.length||draftDays.some(d=>d.prior)&&!reason.trim()} onClick={()=>void publish()}>Publish reviewed schedule</button><button type="button" onClick={()=>setReview(false)}>Back</button>
   </div>}
  </div>
 </section>;
}
