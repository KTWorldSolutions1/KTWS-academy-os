import {regularFieldStudent,returningStudent} from '../lib/returning-training';
import {useState,useEffect} from 'react';
import {campusOf} from '../lib/enterprise';
import {today,type RecordData as R} from '../lib/training';
import {supplementalYard,yardActivities,yardInstructor,yardTimeEditors} from '../lib/yard-rotation';
import {fieldClock,fieldZone} from '../lib/field-time';
import RoadGroupLog from './road-group-log';
import FieldCrews from './field-crews';
import {crewStudentIssue,supplementalFieldWindows} from '../lib/field-crew';

type Props={initialTruck?:string;saveError?:string;role?:string;signedInId?:string;records:R[];busy:boolean;saveMany:(rows:R[])=>Promise<boolean>;onGrade:(student:string,skill:string)=>void};
export default function YardRotation({initialTruck,saveError,role='Owner',signedInId,records,busy,saveMany,onGrade}:Props){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(timer);},[]);
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const [campusId,setCampus]=useState('');
 const campus=campuses.find(r=>r.id===campusId)||campuses.find(r=>/greensboro/i.test(r.name))||campuses[0];
 const id=campus?.id;
 const day=fieldClock(new Date(now).toISOString(),fieldZone(records,id||'')).date||today();
 const instructors=records.filter(r=>id&&yardInstructor(r,id)&&(role!=='Instructor'||!signedInId||r.id===signedInId));
 const vehicles=records.filter(r=>r.kind==='fleet'&&r.campusId===id&&r.status==='Ready');
 const scheduledIds=new Set(records.filter(r=>r.kind==='training-assignments'&&r.campusId===id&&r.date===day&&r.phase==='Yard'&&['Planned','Confirmed'].includes(r.status)).map(r=>r.studentId));
 const students=records.filter(r=>r.kind==='students'&&campusOf(r,records)===id&&(scheduledIds.has(r.id)||regularFieldStudent(r,records,day)||(returningStudent(r,records,day)&&supplementalFieldWindows(r,records,id,day,'Yard').length>0)));
 const [employeeId,setEmployee]=useState(signedInId||'');
 const [unitId,setVehicle]=useState('');
 const [roadCrew,setRoadCrew]=useState<R|null>(null);
 const [section,setSection]=useState<'overview'|'yard'|'road'|'history'|'arrivals'|'handoff'>('overview');
 const [yardCrew,setYardCrew]=useState<R|null>(null);
 const [pupils,setPupils]=useState<string[]>([]);
 const [activity,setActivity]=useState('Pre-trip inspection');
 const [mode,setMode]=useState('Driving');
 const [notes,setNotes]=useState<Record<string,string>>({});
 const [studentSearch,setStudentSearch]=useState('');
 const [feedback,setFeedback]=useState('');
 const [update,setUpdate]=useState('');
 const [historyDate,setHistoryDate]=useState(day);
 const [timeEdit,setTimeEdit]=useState<{id:string;revision:number|undefined;start:string;end:string;reason:string}|null>(null);
 const name=(key:string)=>records.find(x=>x.id===key)?.name||'Former assignment';
 const employee=instructors.some(x=>x.id===employeeId)?employeeId:'';
 const vehicle=vehicles.some(x=>x.id===unitId)?unitId:'';
 const turns=records.filter(r=>r.kind==='yard-turns'&&r.campusId===id&&(r.date===day||r.status==='In progress')).sort((a,b)=>String(a.queuedAt).localeCompare(String(b.queuedAt)));
 const focusedTruck=section==='yard'?yardCrew?.unitId:section==='road'?roadCrew?.unitId:undefined;
 const currentYardCrew=yardCrew?(records.find(r=>r.id===yardCrew.id)||yardCrew):null;
 const rotationStudents=currentYardCrew?students.filter(s=>currentYardCrew.studentIds?.includes(s.id)&&!crewStudentIssue(s,records,id,day,'Yard',currentYardCrew.employeeId,currentYardCrew.unitId)):students;
 const visibleTurns=currentYardCrew?turns.filter(r=>r.unitId===currentYardCrew.unitId):turns;
 const completed=turns.filter(r=>r.status==='Completed');
 const historicalTurns=records.filter(r=>r.kind==='yard-turns'&&r.campusId===id&&r.date===historyDate&&r.status==='Completed').sort((a,b)=>String(a.startedAt).localeCompare(String(b.startedAt)));
 const zone=fieldZone(records,id||'');
 const drivingTotals=completed.filter(r=>r.mode==='Driving').reduce<Record<string,number>>((totals,r)=>{
  totals[r.studentId]=(totals[r.studentId]||0)+Number(r.minutes||0);return totals;
 },{});
 const handoffs=records.filter(r=>r.kind==='yard-handoffs'&&r.campusId===id&&r.date===day);
 const handoff=handoffs.find(r=>r.employeeId===employee);
 const pretrip=activity==='Pre-trip inspection';
 useEffect(()=>{
  if(!initialTruck||!id)return;
  const crew=records.find(r=>r.kind==='field-crews'&&r.campusId===id&&r.unitId===initialTruck&&r.status==='Active')||records.find(r=>r.kind==='field-crews'&&r.campusId===id&&r.unitId===initialTruck&&r.date===day&&r.status==='Planned');
  if(!crew)return;
  setFeedback('');setPupils([]);
  if(crew.phase==='Road'){setRoadCrew(crew);setYardCrew(null);setSection('road');}
  else{setYardCrew(crew);setRoadCrew(null);setEmployee(crew.employeeId);setVehicle(crew.unitId);setSection('yard');}
 },[id,initialTruck]);

 if(!campus)return <p className="panel">No active campus is available.</p>;
 const blocks=records.filter(r=>r.kind==='training-assignments'&&r.campusId===id&&r.date===day&&r.phase==='Yard'&&['Planned','Confirmed'].includes(r.status)&&students.some(s=>s.id===r.studentId));
 const queuedBlocks=new Set(turns.map(r=>r.trainingAssignmentId).filter(Boolean));
 const arrivals=blocks.filter(r=>!queuedBlocks.has(r.id));
 const focusedArrivals=currentYardCrew?arrivals.filter(a=>currentYardCrew.studentIds?.includes(a.studentId)&&(!a.employeeId||a.employeeId===currentYardCrew.employeeId)&&(!a.unitId||a.unitId===currentYardCrew.unitId)):arrivals;
 const alreadyQueued=new Set(turns.filter(r=>['Queued','In progress'].includes(r.status)).map(r=>r.studentId));
 const eligible=rotationStudents.filter(s=>!alreadyQueued.has(s.id)&&[s.name,s.studentNumber,s.studentId,s.id].some(v=>String(v||'').toLowerCase().includes(studentSearch.toLowerCase().trim())));
 async function importBlocks(){
  if(!employee||!vehicle){setFeedback('Choose an instructor and available truck first.');return;}
  const imported=focusedArrivals.filter(a=>(!currentYardCrew||currentYardCrew.studentIds.includes(a.studentId))&&!alreadyQueued.has(a.studentId)&&(!a.employeeId||a.employeeId===employee)&&(!a.unitId||a.unitId===vehicle)&&!crewStudentIssue(students.find(s=>s.id===a.studentId)!,records,id,day,'Yard',employee,vehicle)).filter((a,i,all)=>all.findIndex(b=>b.studentId===a.studentId)===i);
  if(!imported.length){setFeedback('No new eligible yard blocks to import.');return;}
  const rows=imported.map(a=>{const actual=yardActivities.includes(a.lessonObjective)?a.lessonObjective:activity;return ({id:crypto.randomUUID(),kind:'yard-turns',name:name(a.studentId)+' · '+actual,status:'Queued',campusId:id,date:day,employeeId:a.employeeId&&instructors.some(i=>i.id===a.employeeId)?a.employeeId:employee,unitId:a.unitId&&vehicles.some(v=>v.id===a.unitId)?a.unitId:vehicle,studentId:a.studentId,activity:actual,mode:actual==='Pre-trip inspection'?'Pre-trip':mode,queuedAt:new Date().toISOString(),trainingAssignmentId:a.id,scheduledStart:a.start,scheduledEnd:a.end});});
  const ok=await saveMany(rows);setFeedback(ok?'Imported '+rows.length+' scheduled students. No attendance or hours were created.':'Import failed. Refresh the board and retry.');
 }
 async function addStudent(studentId:string){
  if(!studentId||!employee||!vehicle)return setFeedback('Choose an instructor and available truck first.');
  if(alreadyQueued.has(studentId))return setFeedback('Student already has an active rotation entry.');
  const ok=await saveMany([{id:crypto.randomUUID(),kind:'yard-turns',name:name(studentId)+' · '+activity,status:'Queued',campusId:id,date:day,employeeId:employee,unitId:vehicle,studentId,activity,mode:pretrip?'Pre-trip':mode,queuedAt:new Date().toISOString(),manualOverride:true}]);
  setFeedback(ok?'Student added to rotation. No attendance or hours were created.':'Could not add student. Refresh and retry.');
 }
 async function queue(){
  const list=pupils.filter(key=>rotationStudents.some(s=>s.id===key));
  if(!list.length||!employee||!vehicle)return;
  const queuedAt=new Date().toISOString();
  if(await saveMany(list.map(studentId=>({id:crypto.randomUUID(),name:name(studentId)+' · '+activity,kind:'yard-turns',status:'Queued',campusId:id,date:day,employeeId:employee,unitId:vehicle,studentId,activity,mode:pretrip?'Pre-trip':mode,queuedAt}))))setPupils([]);
 }
 function editTime(r:R){setTimeEdit({id:r.id,revision:r.revision,start:fieldClock(r.startedAt,zone).time,end:fieldClock(r.endedAt,zone).time,reason:''});setFeedback('');}
 async function correctTime(r:R){
  if(!timeEdit||timeEdit.id!==r.id||timeEdit.revision!==r.revision){setFeedback('This turn changed. Reopen the correction.');return;}
  const ok=await saveMany([{...r,timeCorrection:{start:timeEdit.start,end:timeEdit.end,reason:timeEdit.reason.trim()}}]);
  setFeedback(ok?'Completed turn time corrected. Original time, reason and reviewer were retained.':'Correction not saved. Check the workspace error.');if(ok)setTimeEdit(null);
 }
 async function finish(rows:R[]){
  await saveMany(rows.map(r=>({...r,status:'Completed',notes:notes[r.id]??r.notes??''})));
 }
 return <div className="yard-rotation">
  {focusedTruck&&<section className="panel truck-focus-head" aria-label="Selected truck workspace"><div className="sectionhead"><div><h2>{name(focusedTruck)} · {section==='yard'?'Yard operations':'Road operations'}</h2><p>{name((section==='yard'?currentYardCrew:roadCrew)?.employeeId)} · {(section==='yard'?currentYardCrew:roadCrew)?.studentIds?.length||0} assigned students</p></div><button onClick={()=>{setSection('overview');setYardCrew(null);setRoadCrew(null);setFeedback('');if(initialTruck){const next=new URL(location.href);next.searchParams.delete('record');history.replaceState(null,'',next);window.dispatchEvent(new Event('academy:navigation'));}}}>← All trucks</button></div></section>}
  <FieldCrews key={id+':'+(focusedTruck||'all')} focusTruck={focusedTruck} campuses={campuses} onCampusChange={next=>{setCampus(next);setEmployee(signedInId||'');setVehicle('');setPupils([]);setRoadCrew(null);setYardCrew(null);setSection('overview');setUpdate('');setTimeEdit(null);}} campus={campus} records={records} role={role} signedInId={signedInId} busy={busy} now={now} selectedTruck={section==='yard'?yardCrew?.unitId:section==='road'?roadCrew?.unitId:undefined} saveMany={saveMany} onYard={crew=>{setYardCrew(crew);setEmployee(crew.employeeId);setVehicle(crew.unitId);setPupils([]);setFeedback('');setSection('yard');requestAnimationFrame(()=>document.querySelector('.truck-focus-head')?.scrollIntoView({block:'start'}));}} onRoad={crew=>{setRoadCrew(crew);setFeedback('');setSection('road');requestAnimationFrame(()=>document.querySelector('.truck-focus-head')?.scrollIntoView({block:'start'}));}}/>
  {!focusedTruck&&<nav className="truck-workspace-nav" aria-label="Yard Turns workspaces">
   <button className={section==='overview'?'primary':''} onClick={()=>setSection('overview')}>Overview</button>
   <button className={section==='yard'?'primary':''} onClick={()=>{setYardCrew(null);setPupils([]);setSection('yard');}}>All yard turns</button>
   <button className={section==='road'?'primary':''} onClick={()=>{setRoadCrew(null);setSection('road');}}>Road log</button>
   <button className={section==='history'?'primary':''} onClick={()=>setSection('history')}>History &amp; corrections</button>
   <button className={section==='arrivals'?'primary':''} onClick={()=>setSection('arrivals')}>Arrivals ({arrivals.length})</button>
   <button className={section==='handoff'?'primary':''} onClick={()=>setSection('handoff')}>Daily update</button>
  </nav>}
  {section==='overview'&&<p className="muted truck-overview-hint">Choose an active truck to manage its training, or open a workspace above for other records.</p>}
  {feedback&&section!=='overview'&&<p role="status" className="notice">{feedback}</p>}
  <div hidden={section!=='yard'} className="truck-workspace">
  {!currentYardCrew&&<section className="panel">
   <div className="sectionhead"><h2>{currentYardCrew?name(currentYardCrew.unitId)+' · Yard turns':'Queue and active turns'}</h2><button disabled={busy} onClick={()=>void saveMany([])}>Refresh board</button></div>
   {!visibleTurns.some(r=>['Queued','In progress'].includes(r.status))&&<p>No queued or active turns.</p>}
   {visibleTurns.filter(r=>['Queued','In progress'].includes(r.status)).map(r=><article className="yard-turn" key={r.id}>
    <div><strong>{name(r.studentId)} · {r.activity}</strong><p className="muted">{r.status==='Queued'?(r.queuedAt?'Waiting · '+Math.max(0,Math.floor((Date.now()-Date.parse(r.queuedAt))/60000))+' min at refresh':'Waiting'):r.mode+' · in progress · '+Math.max(0,Math.floor((now-Date.parse(r.startedAt))/60000))+'m '+String(Math.max(0,Math.floor((now-Date.parse(r.startedAt))/1000))%60).padStart(2,'0')+'s'} · {name(r.employeeId)} · {name(r.unitId)}</p></div>
    {r.status==='In progress'&&<label>Coaching note for {name(r.studentId)}<input maxLength={2000} value={notes[r.id]??r.notes??''} onChange={e=>setNotes({...notes,[r.id]:e.target.value})}/></label>}
    <div className="reportactions">
     {r.status==='Queued'?<button className="primary" disabled={busy||r.date!==day} onClick={()=>void saveMany([{...r,status:'In progress'}])}>Start turn</button>:<button className="primary" disabled={busy} onClick={()=>void finish([r])}>End turn</button>}
     {r.mode==='Pre-trip'&&r.status==='Queued'&&visibleTurns.filter(x=>x.status==='Queued'&&x.mode==='Pre-trip'&&x.employeeId===r.employeeId&&x.unitId===r.unitId).length>1&&<button disabled={busy} onClick={()=>void saveMany(visibleTurns.filter(x=>x.status==='Queued'&&x.mode==='Pre-trip'&&x.employeeId===r.employeeId&&x.unitId===r.unitId).map(x=>({...x,status:'In progress'})))}>Start group pre-trip</button>}
     {r.mode==='Pre-trip'&&r.status==='In progress'&&visibleTurns.filter(x=>x.status==='In progress'&&x.mode==='Pre-trip'&&x.startedAt===r.startedAt&&x.employeeId===r.employeeId&&x.unitId===r.unitId).length>1&&<button disabled={busy} onClick={()=>void finish(visibleTurns.filter(x=>x.status==='In progress'&&x.mode==='Pre-trip'&&x.startedAt===r.startedAt&&x.employeeId===r.employeeId&&x.unitId===r.unitId))}>End group pre-trip</button>}
     <button disabled={busy} onClick={()=>void saveMany([{...r,status:'Cancelled'}])}>Cancel turn</button>
    </div>
   </article>)}
  </section>}
  {!!currentYardCrew&&completed.some(r=>r.unitId===currentYardCrew.unitId)&&<section className="panel"><h3>Completed on {name(currentYardCrew.unitId)} today</h3>{completed.filter(r=>r.unitId===currentYardCrew.unitId).map(r=><div className="yard-turn" key={r.id}><strong>{name(r.studentId)} · {r.activity}</strong><p>{r.minutes} min · {r.mode}</p>{r.mode==='Driving'&&r.activity!=='Shifting'&&<button onClick={()=>onGrade(r.studentId,r.activity)}>Grade maneuver</button>}{yardTimeEditors.includes(role)&&<button onClick={()=>{setHistoryDate(r.date);editTime(r);setSection('history');}}>Edit actual time</button>}</div>)}</section>}
  <details className="panel" id="yard-turn-form" open={!currentYardCrew||undefined}><summary>{currentYardCrew?"Queue additional yard turns":"Queue or import yard turns"}</summary>
   <h2>{currentYardCrew?'Queue another turn · '+name(currentYardCrew.unitId):'Queue yard rotation'} </h2>
   <p className="muted">{currentYardCrew?"Select assigned students and an activity to queue. Start individual maneuvers directly on the truck above.":"Queue an instructor group, then start and end each student’s turn. Pre-trip and observation are tracked separately."}</p>
   <div className="reportactions"><button type="button" disabled={busy||!employee||!vehicle||!focusedArrivals.length} onClick={()=>void importBlocks()}>Import Today’s Training Blocks ({focusedArrivals.length})</button><button type="button" disabled={busy} onClick={()=>void saveMany([])}>Sync Rotation</button></div>
   <label>Search eligible students<input aria-label="Search eligible students" value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Name or student number"/></label>
   <div className="reportactions" aria-label="Manual student assignment">{eligible.slice(0,20).map(x=><button type="button" key={x.id} disabled={busy||!employee||!vehicle} onClick={()=>void addStudent(x.id)}>+ Add Student · {x.name}</button>)}</div>
   <form onSubmit={e=>{e.preventDefault();void queue();}}>
    <div className="formgrid">
     <label>Instructor<select required disabled={!!currentYardCrew} value={employee} onChange={e=>{setEmployee(e.target.value);setUpdate(handoffs.find(r=>r.employeeId===e.target.value)?.notes||'');}}><option value="">Choose instructor</option>{instructors.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
     <label>Ready truck<select required disabled={!!currentYardCrew} value={vehicle} onChange={e=>setVehicle(e.target.value)}><option value="">Choose truck</option>{vehicles.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
     <label>Activity<select value={activity} onChange={e=>setActivity(e.target.value)}>{yardActivities.map(x=><option key={x}>{x}</option>)}</select></label>
     {!pretrip&&<label>Participation<select value={mode} onChange={e=>setMode(e.target.value)}><option>Driving</option><option>Observing</option></select></label>}
    </div>
    <fieldset><legend>Students in this rotation</legend><div className="yard-students">{rotationStudents.map(x=><label className="checkboxlabel" key={x.id}><input type="checkbox" checked={pupils.includes(x.id)} onChange={e=>setPupils(e.target.checked?[...pupils,x.id]:pupils.filter(k=>k!==x.id))}/>{x.name}</label>)}</div>{!rotationStudents.length&&<p>No eligible students in this rotation. Review the truck roster.</p>}</fieldset>
    <button className="primary" disabled={busy||!employee||!vehicle||!pupils.length}>Queue rotation</button>
   </form>
  </details>
  </div>
  <div hidden={section!=='road'} className="truck-workspace"><RoadGroupLog saveError={saveError} key={id+':'+(roadCrew?.id||'manual')+':'+(records.find(r=>r.id===roadCrew?.id)?.revision||0)} crew={roadCrew?(records.find(r=>r.id===roadCrew.id)||roadCrew):undefined} campus={campus} records={records} role={role} signedInId={signedInId} busy={busy} saveMany={saveMany}/></div>
  <div hidden={section!=='arrivals'} className="truck-workspace"><section className="panel"><div className="sectionhead"><h2>Upcoming arrivals</h2><span>{arrivals.length} scheduled blocks</span></div>{!arrivals.length&&<p>No unimported yard blocks for {day} at {campus.name}.</p>}{arrivals.map(a=><p key={a.id}>{name(a.studentId)} · {a.start}–{a.end} · {a.status}</p>)}</section></div>
  <div hidden={section!=='history'} className="truck-workspace"><section className="panel"><h2>Individual driving today</h2><p>Yard roster, least wheel time first. Observation and pre-trip excluded.</p>{Array.from(new Set([...students.map(x=>x.id),...Object.keys(drivingTotals)])).sort((a,b)=>(drivingTotals[a]||0)-(drivingTotals[b]||0)).map(student=><p key={student}><strong>{name(student)}</strong> · {Math.round((drivingTotals[student]||0)*100)/100} min at the wheel</p>)}
  </section>
  <section className="panel"><div className="sectionhead"><h2>Completed yard turns &amp; time corrections</h2></div>
   <label>Training date<input type="date" max={day} value={historyDate} onChange={e=>{setHistoryDate(e.target.value);setTimeEdit(null);}}/></label>
   <p className="muted">Review recorded start and end times in campus local time. Managers may correct an actual completed turn with a reason; original timestamps remain in history. Yard rotation minutes are not a second attendance credit.</p>
   {!historicalTurns.length&&<p>No completed yard turns for this date.</p>}
   {historicalTurns.map(r=><article className="yard-turn" key={r.id}>
    <strong>{name(r.studentId)} · {r.activity}</strong><p>{fieldClock(r.startedAt,zone).time||'—'}–{fieldClock(r.endedAt,zone).time||'—'} · {r.minutes} min · {r.mode} · {name(r.employeeId)} · {name(r.unitId)}{r.notes?' · '+r.notes:''}</p>
    <div className="reportactions">{r.mode==='Driving'&&r.activity!=='Shifting'&&<button onClick={()=>onGrade(r.studentId,r.activity)}>Grade maneuver</button>}{yardTimeEditors.includes(role)&&<button type="button" disabled={busy} onClick={()=>editTime(r)}>Edit actual time</button>}</div>
    {timeEdit?.id===r.id&&<form onSubmit={e=>{e.preventDefault();void correctTime(r);}}><div className="formgrid">
     <label>Actual start<input required type="time" step="1" value={timeEdit.start} onChange={e=>setTimeEdit({...timeEdit,start:e.target.value})}/></label>
     <label>Actual end<input required type="time" step="1" value={timeEdit.end} onChange={e=>setTimeEdit({...timeEdit,end:e.target.value})}/></label>
     <label>Correction reason<input required maxLength={1000} value={timeEdit.reason} onChange={e=>setTimeEdit({...timeEdit,reason:e.target.value})}/></label>
    </div><div className="reportactions"><button className="primary" disabled={busy||!timeEdit.reason.trim()||!timeEdit.start||!timeEdit.end}>Save corrected time</button><button type="button" onClick={()=>setTimeEdit(null)}>Cancel edit</button></div></form>}
    {!!r.timeCorrections?.length&&<details><summary>{r.timeCorrections.length} time correction(s)</summary>{r.timeCorrections.map((x:any,i:number)=><p key={i}>{fieldClock(x.before.startedAt,zone).time}–{fieldClock(x.before.endedAt,zone).time} ({x.before.minutes} min) → {fieldClock(x.after.startedAt,zone).time}–{fieldClock(x.after.endedAt,zone).time} ({x.after.minutes} min) · {x.reason} · {x.by} · {fieldClock(x.at,zone).date} {fieldClock(x.at,zone).time}</p>)}</details>}
   </article>)}
  </section>
  </div>
  <div hidden={section!=='handoff'} className="truck-workspace"><section className="panel"><h2>End-of-day update</h2><p className="muted">Saved updates appear in the lead instructor’s Friday report worksheet.</p><label>Update instructor<select value={employee} onChange={e=>{setEmployee(e.target.value);setYardCrew(null);setUpdate(handoffs.find(r=>r.employeeId===e.target.value)?.notes||'');}}><option value="">Choose instructor</option>{instructors.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
   <form onSubmit={async e=>{e.preventDefault();if(!employee||!update.trim())return;await saveMany([{...handoff,id:['yard-update',employee,id,day].join(':'),kind:'yard-handoffs',name:name(employee)+' yard update',campusId:id,date:day,employeeId:employee,status:'Submitted',notes:update.trim()}]);}}>
    <label>Training progress, coaching needs, and next steps<textarea required maxLength={2000} value={update} onChange={e=>setUpdate(e.target.value)}/></label>
    <button className="primary" disabled={busy||!employee||!update.trim()}>Save yard update</button>
   </form>
   {handoffs.map(r=><p key={r.id}><strong>{name(r.employeeId)}</strong><br/>{r.notes}</p>)}
  </section></div>
 </div>;
}
