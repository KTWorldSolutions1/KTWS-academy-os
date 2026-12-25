import {regularFieldStudent,returningStudent} from '../lib/returning-training';
import {useState} from 'react';
import {campusOf} from '../lib/enterprise';
import {today,type RecordData as R} from '../lib/training';
import {supplementalYard,yardActivities,yardInstructor} from '../lib/yard-rotation';

type Props={signedInId?:string;records:R[];busy:boolean;saveMany:(rows:R[])=>Promise<boolean>;onGrade:(student:string,skill:string)=>void};
export default function YardRotation({signedInId,records,busy,saveMany,onGrade}:Props){
 const day=today();
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const [campusId,setCampus]=useState('');
 const campus=campuses.find(r=>r.id===campusId)||campuses.find(r=>/greensboro/i.test(r.name))||campuses[0];
 const id=campus?.id;
 const instructors=records.filter(r=>id&&yardInstructor(r,id)&&(!signedInId||r.id===signedInId));
 const vehicles=records.filter(r=>r.kind==='fleet'&&r.campusId===id&&r.status==='Ready');
 const students=records.filter(r=>r.kind==='students'&&campusOf(r,records)===id&&(regularFieldStudent(r,records,day)||(returningStudent(r,records,day)&&supplementalYard(records,r.id,id,day).length>0)));
 const [employeeId,setEmployee]=useState(signedInId||'');
 const [unitId,setVehicle]=useState('');
 const [pupils,setPupils]=useState<string[]>([]);
 const [activity,setActivity]=useState('Pre-trip inspection');
 const [mode,setMode]=useState('Driving');
 const [notes,setNotes]=useState<Record<string,string>>({});
 const [update,setUpdate]=useState('');
 const name=(key:string)=>records.find(x=>x.id===key)?.name||'Former assignment';
 const employee=instructors.some(x=>x.id===employeeId)?employeeId:'';
 const vehicle=vehicles.some(x=>x.id===unitId)?unitId:'';
 const turns=records.filter(r=>r.kind==='yard-turns'&&r.campusId===id&&(r.date===day||r.status==='In progress')).sort((a,b)=>String(a.queuedAt).localeCompare(String(b.queuedAt)));
 const completed=turns.filter(r=>r.status==='Completed');
 const drivingTotals=completed.filter(r=>r.mode==='Driving').reduce<Record<string,number>>((totals,r)=>{
  totals[r.studentId]=(totals[r.studentId]||0)+Number(r.minutes||0);return totals;
 },{});
 const handoffs=records.filter(r=>r.kind==='yard-handoffs'&&r.campusId===id&&r.date===day);
 const handoff=handoffs.find(r=>r.employeeId===employee);
 const pretrip=activity==='Pre-trip inspection';
 if(!campus)return <p className="panel">No active campus is available.</p>;
 async function queue(){
  const list=pupils.filter(key=>students.some(s=>s.id===key));
  if(!list.length||!employee||!vehicle)return;
  const queuedAt=new Date().toISOString();
  if(await saveMany(list.map(studentId=>({id:crypto.randomUUID(),name:name(studentId)+' · '+activity,kind:'yard-turns',status:'Queued',campusId:id,date:day,employeeId:employee,unitId:vehicle,studentId,activity,mode:pretrip?'Pre-trip':mode,queuedAt}))))setPupils([]);
 }
 async function finish(rows:R[]){
  await saveMany(rows.map(r=>({...r,status:'Completed',notes:notes[r.id]||''})));
 }
 return <div className="yard-rotation">
  <section className="panel">
   <h2>Yard rotation · {day}</h2>
   <p className="muted">Queue an instructor group, then start and end each student’s turn on the yard. Pre-trip and observation are tracked separately from time at the wheel.</p>
   <form onSubmit={e=>{e.preventDefault();void queue();}}>
    <div className="formgrid">
     <label>Yard campus<select value={id} onChange={e=>{setCampus(e.target.value);setPupils([]);setUpdate('');}}>{campuses.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     <label>Instructor<select required value={employee} onChange={e=>{setEmployee(e.target.value);setUpdate(handoffs.find(r=>r.employeeId===e.target.value)?.notes||'');}}><option value="">Choose instructor</option>{instructors.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
     <label>Ready truck<select required value={vehicle} onChange={e=>setVehicle(e.target.value)}><option value="">Choose truck</option>{vehicles.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
     <label>Activity<select value={activity} onChange={e=>setActivity(e.target.value)}>{yardActivities.map(x=><option key={x}>{x}</option>)}</select></label>
     {!pretrip&&<label>Participation<select value={mode} onChange={e=>setMode(e.target.value)}><option>Driving</option><option>Observing</option></select></label>}
    </div>
    <fieldset><legend>Students in this rotation</legend><div className="yard-students">{students.map(x=><label className="checkboxlabel" key={x.id}><input type="checkbox" checked={pupils.includes(x.id)} onChange={e=>setPupils(e.target.checked?[...pupils,x.id]:pupils.filter(k=>k!==x.id))}/>{x.name}</label>)}</div>{!students.length&&<p>No students in Yard or Road at this campus.</p>}</fieldset>
    <button className="primary" disabled={busy||!employee||!vehicle||!pupils.length}>Queue rotation</button>
   </form>
  </section>
  <section className="panel">
   <div className="sectionhead"><h2>Queue and active turns</h2><button disabled={busy} onClick={()=>void saveMany([])}>Refresh board</button></div>
   {!turns.some(r=>['Queued','In progress'].includes(r.status))&&<p>No queued or active turns.</p>}
   {turns.filter(r=>['Queued','In progress'].includes(r.status)).map(r=><article className="yard-turn" key={r.id}>
    <div><strong>{name(r.studentId)} · {r.activity}</strong><p className="muted">{r.status==='Queued'?(r.queuedAt?'Waiting · '+Math.max(0,Math.floor((Date.now()-Date.parse(r.queuedAt))/60000))+' min at refresh':'Waiting'):r.mode+' · in progress'} · {name(r.employeeId)} · {name(r.unitId)}</p></div>
    {r.status==='In progress'&&<label>Coaching note for {name(r.studentId)}<input maxLength={2000} value={notes[r.id]||''} onChange={e=>setNotes({...notes,[r.id]:e.target.value})}/></label>}
    <div className="reportactions">
     {r.status==='Queued'?<button className="primary" disabled={busy||r.date!==day} onClick={()=>void saveMany([{...r,status:'In progress'}])}>Start turn</button>:<button className="primary" disabled={busy} onClick={()=>void finish([r])}>End turn</button>}
     {r.mode==='Pre-trip'&&r.status==='Queued'&&turns.filter(x=>x.status==='Queued'&&x.mode==='Pre-trip'&&x.employeeId===r.employeeId&&x.unitId===r.unitId).length>1&&<button disabled={busy} onClick={()=>void saveMany(turns.filter(x=>x.status==='Queued'&&x.mode==='Pre-trip'&&x.employeeId===r.employeeId&&x.unitId===r.unitId).map(x=>({...x,status:'In progress'})))}>Start group pre-trip</button>}
     {r.mode==='Pre-trip'&&r.status==='In progress'&&turns.filter(x=>x.status==='In progress'&&x.mode==='Pre-trip'&&x.startedAt===r.startedAt&&x.employeeId===r.employeeId&&x.unitId===r.unitId).length>1&&<button disabled={busy} onClick={()=>void finish(turns.filter(x=>x.status==='In progress'&&x.mode==='Pre-trip'&&x.startedAt===r.startedAt&&x.employeeId===r.employeeId&&x.unitId===r.unitId))}>End group pre-trip</button>}
     <button disabled={busy} onClick={()=>void saveMany([{...r,status:'Cancelled'}])}>Cancel turn</button>
    </div>
   </article>)}
  </section>
  <section className="panel"><h2>Individual driving today</h2><p>Yard roster, least wheel time first. Observation and pre-trip excluded.</p>{Array.from(new Set([...students.map(x=>x.id),...Object.keys(drivingTotals)])).sort((a,b)=>(drivingTotals[a]||0)-(drivingTotals[b]||0)).map(student=><p key={student}><strong>{name(student)}</strong> · {Math.round((drivingTotals[student]||0)*100)/100} min at the wheel</p>)}
   {!turns.some(r=>r.status==='Completed')&&<p>No completed turns today.</p>}
   {turns.filter(r=>r.status==='Completed').map(r=><article className="yard-turn" key={r.id}><strong>{name(r.studentId)} · {r.activity}</strong><p>{r.minutes} min · {r.mode} · {name(r.employeeId)}{r.notes?' · '+r.notes:''}</p>{r.mode==='Driving'&&r.activity!=='Shifting'&&<button onClick={()=>onGrade(r.studentId,r.activity)}>Grade maneuver</button>}</article>)}
  </section>
  <section className="panel"><h2>End-of-day update</h2><p className="muted">Select your instructor record above. Saved updates appear in the lead instructor’s Friday report worksheet.</p>
   <form onSubmit={async e=>{e.preventDefault();if(!employee||!update.trim())return;await saveMany([{...handoff,id:['yard-update',employee,id,day].join(':'),kind:'yard-handoffs',name:name(employee)+' yard update',campusId:id,date:day,employeeId:employee,status:'Submitted',notes:update.trim()}]);}}>
    <label>Training progress, coaching needs, and next steps<textarea required maxLength={2000} value={update} onChange={e=>setUpdate(e.target.value)}/></label>
    <button className="primary" disabled={busy||!employee||!update.trim()}>Save yard update</button>
   </form>
   {handoffs.map(r=><p key={r.id}><strong>{name(r.employeeId)}</strong><br/>{r.notes}</p>)}
  </section>
 </div>;
}
