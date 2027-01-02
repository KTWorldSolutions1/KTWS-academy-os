'use client';
import {returningStudent} from '../lib/returning-training';
import {studentGroupWindows} from '../lib/group-plan';
import RotationReview from './rotation-review';
import TrainingScheduleBuilder from './training-schedule-builder';
import {createPortal} from 'react-dom';
import {weekDates} from '../lib/staff-scheduling';
import {useState} from 'react';
import {AlertTriangle,CalendarDays,CheckCircle2,ClipboardCheck,Plus,ShieldAlert,Truck} from 'lucide-react';
import {today,type RecordData as R} from '../lib/training';
import {completedLessonEvidence,sameDayVehicleCheck,dispatchRecordProblem,dispatchOverlap,unresolvedVehicleDefects} from '../lib/training-dispatch';
type Props={initialDay?:string;records:R[];role:string;saveMany:(r:R[])=>Promise<boolean>;busy:boolean;demo:boolean;onStudent:(id:string)=>void};
const phases=['Classroom','Yard','Road'];
const statusOrder=['Planned','Confirmed','Completed','Cancelled'];
export default function SchoolDispatch({initialDay,records,role,saveMany,busy,demo,onStudent}:Props){
 const [scope,setScope]=useState('week');
 const [day,setDay]=useState(initialDay&&/^\d{4}-\d{2}-\d{2}$/.test(initialDay)&&Number.isFinite(Date.parse(initialDay))&&new Date(initialDay).toISOString().slice(0,10)===initialDay?initialDay:today()),[campusId,setCampusId]=useState(''),[form,setForm]=useState<any>(null),[inspection,setInspection]=useState<any>(null),[message,setMessage]=useState(''),[error,setError]=useState('');
 const manager=['Owner','Campus manager'].includes(role);
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const campus=campuses.find(r=>r.id===campusId)||campuses[0];
 const students=records.filter(r=>r.kind==='students'&&r.campusId===campus?.id&&r.status!=='Withdrawn');
 const instructors=records.filter(r=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(campus?.id)&&['Instructor','Campus manager'].includes(r.accessRole));
 const vehicles=records.filter(r=>r.kind==='fleet'&&r.campusId===campus?.id);
 const runs=records.filter(r=>r.kind==='training-assignments'&&r.campusId===campus?.id&&r.date===day&&(manager||r.status!=='Planned'&&students.some(s=>s.id===r.studentId))).sort((a,b)=>a.start.localeCompare(b.start));
 const holds=vehicles.filter(x=>unresolvedVehicleDefects(records,x.id).length);
 const unresolved=vehicles.flatMap(v=>unresolvedVehicleDefects(records,v.id).map(d=>({vehicle:v,defect:d})));
 const label=(kind:string,id:string)=>records.find(r=>r.kind===kind&&r.id===id)?.name||'Not found';
 function add(){
  setError('');setMessage('');
  if(!manager)return;
  setForm({id:crypto.randomUUID(),kind:'training-assignments',name:'Planned school lesson',status:'Planned',campusId:campus?.id||'',studentId:'',employeeId:instructors[0]?.id||'',unitId:'',date:day,start:'09:00',end:'10:00',phase:'Classroom',lessonObjective:'',routeName:'',notes:''});
 }
 function substitute(lesson:R){
  if(!manager)return;
  setError('');setMessage('');
  const alternative=instructors.find(i=>i.id!==lesson.employeeId);
  const {revision,completedBy,completedAt,trainingGroupId,...copy}=lesson;
  setForm({...copy,id:crypto.randomUUID(),name:'Replacement for '+lesson.name,status:'Planned',employeeId:alternative?.id||lesson.employeeId,replacesId:lesson.id});
 }
  async function submit(r:R,close:()=>void){
  setError('');setMessage('');
  if(demo){setError('Leave practice mode before saving a real training plan or safety check.');return;}
  const original=r.kind==='training-assignments'&&r.replacesId?records.find(x=>x.kind==='training-assignments'&&x.id===r.replacesId):null;
  if(r.replacesId&&(!original||!['Planned','Confirmed'].includes(original.status))){setError('The original lesson is no longer available. Reload the plan before replacing it.');return;}
  const batch=original?[{...original,status:'Cancelled'},r]:[r];
  const checkedRecords=original?[...records.filter(x=>x.id!==original.id),...batch]:records;
  const validation=dispatchRecordProblem(r,checkedRecords,role,today());
  if(validation){setError(validation.error);return;}
  const ok=await saveMany(batch);if(ok){close();setMessage(original?'Replacement lesson saved and original cancelled together. No training hours were credited.':r.kind==='vehicle-checks'?'Safety entry saved. Unresolved defects block future vehicle assignments until formally cleared.':'Training plan saved. No attendance or training hours have been credited.');}
  else setError('Could not save. Check the school warning and reload to avoid conflicting assignments.');
 }
 function reportDefect(vehicle:R){
  setError('');setMessage('');setInspection({id:crypto.randomUUID(),kind:'vehicle-checks',name:'Vehicle check — '+vehicle.name,status:'Defect reported',campusId:vehicle.campusId,unitId:vehicle.id,date:today(),notes:''});
 }
 function recordTruckCheck(vehicle:R){
  setError('');setMessage('');
  setInspection({id:crypto.randomUUID(),kind:'vehicle-checks',name:'School truck check — '+vehicle.name,status:'Passed',campusId:vehicle.campusId,unitId:vehicle.id,date:today(),notes:''});
 }
  function clearDefect(vehicle:R,defect:R){
  setError('');setMessage('');if(!manager)return;
  setInspection({id:crypto.randomUUID(),kind:'vehicle-checks',name:'Repair approval — '+vehicle.name,status:'Cleared',campusId:vehicle.campusId,unitId:vehicle.id,defectId:defect.id,date:today(),notes:''});
 }
 return <div className="ops-dispatch"><section className="panel"><div className="sectionhead"><div><p className="eyebrow">RUN THE TRAINING DAY</p><h2>Daily Training Plan</h2><p className="muted">See who trains, where, when and in which truck. Plans do not create attendance or certified driving hours.</p></div><CalendarDays size={30}/></div><div className="formgrid"><label>Campus<select value={campus?.id||''} onChange={e=>{setCampusId(e.target.value);setForm(null);setInspection(null);}}>{campuses.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Training date<input type="date" value={day} onChange={e=>{setDay(e.target.value);setForm(null);}}/></label></div><div className="dispatch-kpis"><span><strong>{runs.filter(r=>r.status!=='Cancelled').length}</strong><small>Lessons planned</small></span><span><strong>{new Set(runs.filter(r=>r.status!=='Cancelled').map(r=>r.studentId)).size}</strong><small>Students assigned</small></span><span><strong>{vehicles.filter(r=>r.status==='Ready'&&!unresolvedVehicleDefects(records,r.id).length).length}</strong><small>Trucks without recorded holds</small></span><span><strong>{unresolved.length}</strong><small>Safety reports still open</small></span></div>{manager&&<button className="primary" disabled={busy||!campus||!students.length||!instructors.length} onClick={add}><Plus size={17}/>Plan a lesson</button>}{!students.length&&<p className="muted">No active students are available at this campus. Check the student list before building a schedule.</p>}</section>
 {manager&&day&&campus&&<TrainingScheduleBuilder key={campus.id} records={records} campus={campus} day={day} onDay={setDay} role={role} busy={busy} demo={demo} saveMany={saveMany} onStudent={onStudent}/>} 
 {day&&campus&&/greensboro/i.test(campus.name)&&<RotationReview key={campus.id+day} records={records} campus={campus.id} day={day} manager={manager&&!demo} busy={busy} saveMany={saveMany}/>}
 {day&&campus&&<section className="panel rotation-print"><h2>{campus.name} · Training rotation</h2>
 <label>Schedule view<select value={scope} onChange={e=>setScope(e.target.value)}><option value="week">Week</option><option value="day">Day</option></select></label>
 <p>Planned lessons are drafts. Review the day before publishing. Scheduled time earns no hours.</p>
 <button onClick={()=>window.print()}>Print {scope}</button>
 {createPortal(<section className="schedule-paper"><h1>{campus.name} · {scope==='week'?'Weekly':'Daily'} rotation</h1>
 <p>{demo?'Practice schedule · fictional data':'Planned lessons are drafts'} · No attendance credit</p>
 {(scope==='week'?weekDates(day):[day]).map(date=><section key={date}><h2>{date}</h2>
 {students.flatMap(s=>studentGroupWindows(s,records,date).filter(w=>w.date===date).map(w=>({s,w})))
  .sort((a,b)=>a.w.start.localeCompare(b.w.start))
  .map(({s,w},i)=><p key={s.id+i}>{w.start}–{w.end} ET · {w.label} · {s.name}</p>)}
 {records.filter(x=>x.kind==='training-assignments'&&x.campusId===campus.id&&x.date===date&&x.status!=='Cancelled'&&(manager||x.status!=='Planned')&&!records.some(s=>s.id===x.studentId&&s.status==='Withdrawn')).sort((a,b)=>a.start.localeCompare(b.start)).map(x=>
 <p key={x.id}>{x.start}–{x.end} · {x.phase} · {label('students',x.studentId)} · {label('staff',x.employeeId)} · {x.unitId?label('fleet',x.unitId):'Classroom'} · {x.status}{x.supplemental?' · Supplemental':''}</p>)}</section>)}</section>,document.body)}
 <details open={!manager||undefined}><summary>Individual schedule records</summary>{(scope==='week'?weekDates(day):[day]).map(date=><div key={date}><button onClick={()=>setDay(date)}>{date}</button>
 {records.filter(x=>x.kind==='training-assignments'&&x.campusId===campus.id&&x.date===date&&x.status!=='Cancelled'&&(manager||x.status!=='Planned')&&!records.some(s=>s.id===x.studentId&&s.status==='Withdrawn')).sort((a,b)=>a.start.localeCompare(b.start)).map(x=>
 <p key={x.id}>{x.start}–{x.end} · {x.phase} · {label('students',x.studentId)} · {label('staff',x.employeeId)} · {x.unitId?label('fleet',x.unitId):'Classroom'} · {x.status}{x.supplemental?' · Supplemental':''}</p>)}</div>)}</details></section>}
 {holds.length>0&&<section className="panel dispatch-danger"><div className="sectionhead"><h2><ShieldAlert size={22}/> Truck safety holds</h2><span className="badge warn">{unresolved.length} unresolved</span></div><p className="muted">A defect report blocks new lessons with that vehicle. A qualified manager must verify repairs and record clearance; the truck also needs to be marked Ready in the fleet record.</p>{unresolved.map(x=><div className="reportrow" key={x.defect.id}><div><b>{x.vehicle.name}</b><small>Reported {x.defect.date} by {x.defect.checkedBy||'A school employee'} • {x.defect.notes}</small></div>{manager&&<button onClick={()=>clearDefect(x.vehicle,x.defect)}>Review repair</button>}</div>)}</section>}
 <section className="panel"><div className="sectionhead"><div><h2>Lessons for {day}</h2><p className="muted">Only actual instructor entries on the attendance page count as training evidence.</p></div><span className="badge">{runs.length} saved</span></div>{phases.map(phase=><div className="dispatch-phase" key={phase}><h3>{phase}</h3>{runs.filter(x=>x.phase===phase).map(x=>{const held=!!x.unitId&&unresolvedVehicleDefects(records,x.unitId).some(d=>d.date<=x.date);return <div className="dispatch-entry" key={x.id}><span className={'dispatch-time '+(x.status==='Cancelled'?'muted':'')}>{x.start}–{x.end}</span><div><button className="dispatch-name" onClick={()=>onStudent(x.studentId)}>{label('students',x.studentId)}</button><small>{label('staff',x.employeeId)}{x.unitId?' • '+label('fleet',x.unitId):''}{x.routeName?' • '+x.routeName:''}</small><small>{x.lessonObjective}</small>{held&&<p className="error"><AlertTriangle size={14}/> Safety hold requires review before training.</p>}</div><span className={'badge '+(x.status==='Confirmed'?'good':x.status==='Cancelled'?'muted':'')}>{x.status}</span>{manager&&x.status!=='Cancelled'&&x.status!=='Completed'&&<div className="dispatch-buttons"><button disabled={busy} onClick={()=>substitute(x)}>Replace</button>{x.status==='Planned'&&<button disabled={busy} onClick={()=>submit({...x,status:'Confirmed'},()=>{})}>Publish lesson</button>}{x.status==='Confirmed'&&<button disabled={busy||!completedLessonEvidence(x,records)||(!!x.unitId&&!sameDayVehicleCheck(x,records))} title={!completedLessonEvidence(x,records)?'Record actual instructor attendance before closing':x.unitId&&!sameDayVehicleCheck(x,records)?'Record a truck check for this training day':'Manager confirms lesson evidence'} onClick={()=>submit({...x,status:'Completed'},()=>{})}>Finish</button>}<button disabled={busy} onClick={()=>submit({...x,status:'Cancelled'},()=>{})}>Cancel</button></div>}</div>;})}{!runs.some(x=>x.phase===phase)&&<p className="muted">No lessons entered for {phase.toLowerCase()}.</p>}</div>)}</section>
 <section className="panel"><div className="sectionhead"><div><h2>Truck checks & repairs</h2><p className="muted">Instructors can report defects. Only school management can approve clearance.</p></div><Truck size={26}/></div>{vehicles.map(v=><div className="reportrow" key={v.id}><div><b>{v.name}</b><small>{v.unit||'No truck number'} · {v.status}{unresolvedVehicleDefects(records,v.id).length?' · Safety hold':''}</small></div><div className="dispatch-buttons">{v.status==='Ready'&&!unresolvedVehicleDefects(records,v.id).length&&<button disabled={busy} onClick={()=>recordTruckCheck(v)}>Record truck check</button>}<button disabled={busy} onClick={()=>reportDefect(v)}>Report defect</button></div></div>)}{!vehicles.length&&<p className="muted">Add training trucks under Trucks & Equipment first.</p>}</section>
 {form&&<section className="panel dispatch-editor"><div className="sectionhead"><h2>{form.replacesId?'Replace instructor or move lesson':'Plan a training lesson'}</h2><button onClick={()=>setForm(null)}>Cancel</button></div><form onSubmit={e=>{e.preventDefault();submit(form,()=>setForm(null));}}>{form.replacesId&&<p className="notice">Saving will cancel the original lesson and create this replacement together. The original attendance and history are preserved. Choose a different instructor, time, or truck.</p>}<fieldset><legend>Legacy individual rotation blocks · use the builder for current campus hours</legend>
 {['07:00–09:00','09:00–11:00','12:00–14:00','14:00–16:00'].map(slot=><button type="button" key={slot} onClick={()=>setForm({...form,start:slot.slice(0,5),end:slot.slice(6)})}>{slot}</button>)}
 <label><input type="checkbox" checked={!!form.supplemental} disabled={students.some(x=>x.id===form.studentId&&returningStudent(x,records,form.date))} onChange={e=>setForm({...form,supplemental:e.target.checked})}/>Supplemental training · retain graduation status</label></fieldset>
 <div className="formgrid"><label>Student<select required disabled={!!form.replacesId} value={form.studentId} onChange={e=>setForm({...form,studentId:e.target.value,supplemental:students.some(x=>x.id===e.target.value&&returningStudent(x,records,form.date))})}><option value="">Choose student</option>{students.map(x=><option key={x.id} value={x.id}>{x.name} · {returningStudent(x,records,form.date)?'Supplemental':x.status}</option>)}</select></label><label>Instructor<select value={form.employeeId} onChange={e=>setForm({...form,employeeId:e.target.value})}>{instructors.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Training area<select disabled={!!form.replacesId} value={form.phase} onChange={e=>setForm({...form,phase:e.target.value,unitId:e.target.value==='Classroom'?'':form.unitId})}>{phases.map(x=><option key={x}>{x}</option>)}</select></label>{form.phase!=='Classroom'&&<label>Truck<select value={form.unitId} required onChange={e=>setForm({...form,unitId:e.target.value})}><option value="">Select ready truck</option>{vehicles.filter(v=>v.status==='Ready'&&!unresolvedVehicleDefects(records,v.id).length).map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>}<label>Lesson date<input type="date" min={today()} value={form.date} onChange={e=>setForm({...form,date:e.target.value,supplemental:form.supplemental||students.some(x=>x.id===form.studentId&&returningStudent(x,records,e.target.value))})}/></label><label>Start<input type="time" value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>End<input type="time" value={form.end} onChange={e=>setForm({...form,end:e.target.value})}/></label><label>Route or yard area<input maxLength={300} value={form.routeName} onChange={e=>setForm({...form,routeName:e.target.value})}/></label></div><label>What will this student practice?<textarea required minLength={4} maxLength={500} value={form.lessonObjective} onChange={e=>setForm({...form,lessonObjective:e.target.value})} placeholder="Pre-trip inspection, straight line backing, local road route…"/></label><button className="primary" disabled={busy} type="submit">{form.replacesId?'Save replacement & cancel old lesson':'Save lesson plan'}</button></form></section>}
 {inspection&&<section className="panel dispatch-editor"><div className="sectionhead"><h2>{inspection.status==='Cleared'?'Review repair and clear defect':inspection.status==='Passed'?'Record school truck check':'Report a truck defect'}</h2><button onClick={()=>setInspection(null)}>Cancel</button></div><form onSubmit={e=>{e.preventDefault();submit(inspection,()=>setInspection(null));}}><p><strong>{label('fleet',inspection.unitId)}</strong> • {inspection.date}</p><label>{inspection.status==='Cleared'?'What was repaired, checked and approved?':inspection.status==='Passed'?'Which approved school vehicle checks were performed?':'Describe the defect and why the truck needs attention'}<textarea required minLength={inspection.status==='Passed'?10:8} maxLength={3000} value={inspection.notes} onChange={e=>setInspection({...inspection,notes:e.target.value})}/></label><button className="primary" disabled={busy} type="submit">{inspection.status==='Cleared'?'Record manager repair approval':inspection.status==='Passed'?'Save school truck check':'Save safety report'}</button></form></section>}
 {error&&<p className="error" role="alert">{error}</p>}{message&&<p className="notice" role="status">{message}</p>}
 <p className="footnote">This scheduling board is not a required FMCSA training certification, driver-hours audit, road test appointment, or substitute for independent vehicle inspection and campus safety procedures. A school truck check is staff-recorded evidence, not a certified DOT inspection. Finishing a lesson requires matching actual attendance and, for yard/road, a recorded same-day truck check.</p></div>;
}
