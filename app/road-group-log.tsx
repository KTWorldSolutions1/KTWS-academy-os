import {useState} from 'react';
import {activeSessions,duration,type RecordData as R} from '../lib/training';
import {fieldClock,fieldZone} from '../lib/field-time';
import {roadGroupEligible,roadGroupSession,roadGroupSource} from '../lib/road-group';
import {yardInstructor} from '../lib/yard-rotation';

type Props={campus:R;records:R[];role:string;signedInId?:string;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>};
export default function RoadGroupLog({campus,records,role,signedInId,busy,saveMany}:Props){
 const clock=fieldClock(new Date().toISOString(),fieldZone(records,campus.id));
 const [date,setDate]=useState(clock.date),[employee,setEmployee]=useState(signedInId||''),[unit,setUnit]=useState('');
 const [group,setGroup]=useState<string[]>([]),[driver,setDriver]=useState(''),[start,setStart]=useState(''),[end,setEnd]=useState('');
 const [notes,setNotes]=useState(''),[attested,setAttested]=useState(false),[message,setMessage]=useState('');
 const instructors=records.filter(r=>yardInstructor(r,campus.id)&&(role!=='Instructor'||r.id===signedInId));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&(r.status==='Ready'||date<clock.date));
 const eligible=records.filter(r=>roadGroupEligible(r,records,campus.id,date)).sort((a,b)=>a.name.localeCompare(b.name));
 const chosen=eligible.filter(r=>group.includes(r.id)),staff=instructors.find(r=>r.id===employee),truck=trucks.find(r=>r.id===unit);
 const hours=start&&end?duration(start,end,0):0;
 const canSave=!!staff&&!!truck&&chosen.some(r=>r.id===driver)&&start<end&&hours>0&&hours<=12&&date<=clock.date&&notes.trim()&&attested;
 const reset=()=>{setAttested(false);setMessage('');};
 function roster(studentId:string,checked:boolean){setGroup(old=>checked?[...old,studentId]:old.filter(id=>id!==studentId));if(!checked&&driver===studentId)setDriver('');reset();}
 async function book(){
  if(!canSave||!staff||!truck)return;
  const groupId=crypto.randomUUID();
  const rows=chosen.map(s=>({...s,sessions:[...(s.sessions||[]),roadGroupSession({id:crypto.randomUUID(),groupId,date,start,end,driver:s.id===driver,instructor:staff,truck,notes:notes.trim()})]}));
  if(await saveMany(rows)){setMessage('Road interval saved: '+chosen.find(r=>r.id===driver)?.name+' drove; '+(chosen.length-1)+' student(s) observed. Student training histories were updated.');setStart(end);setEnd('');setDriver('');setAttested(false);setNotes('');}
  else setMessage('Not saved. Review the workspace error and any existing overlapping time. Your inputs are retained.');
 }
 const saved=records.filter(r=>r.kind==='students'&&r.campusId===campus.id).flatMap(s=>activeSessions(s).filter((x:any)=>x.source===roadGroupSource&&x.date===date).map((x:any)=>({student:s.name,...x}))).sort((a,b)=>String(a.start).localeCompare(String(b.start)));
 return <section className="panel" aria-label="Road group logging">
  <div className="sectionhead"><div><h2>Road driving &amp; observation</h2><p className="muted">Record the road truck independently of the yard. Choose the students who actually rode together, then log one completed interval for each actual driver. Others receive observation only.</p></div></div>
  <form onSubmit={e=>{e.preventDefault();void book();}}>
   <div className="formgrid">
    <label>Road training date<input type="date" required max={clock.date} value={date} onChange={e=>{setDate(e.target.value);setGroup([]);setDriver('');reset();}}/></label>
    <label>Road instructor<select required value={staff?.id||''} onChange={e=>{setEmployee(e.target.value);reset();}}><option value="">Choose actual instructor</option>{instructors.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Road truck<select required value={truck?.id||''} onChange={e=>{setUnit(e.target.value);reset();}}><option value="">Choose actual truck</option>{trucks.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
   </div>
   <fieldset><legend>Students in the road truck</legend><div className="yard-students">{eligible.map(s=><label className="checkboxlabel" key={s.id}><input type="checkbox" checked={group.includes(s.id)} onChange={e=>roster(s.id,e.target.checked)}/>{s.name}</label>)}</div>{!eligible.length&&<p>No eligible students for this date.</p>}</fieldset>
   <div className="formgrid">
    <label>Actual student driver<select required value={driver} onChange={e=>{setDriver(e.target.value);reset();}}><option value="">Choose the student who drove</option>{chosen.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label>
    <label>Actual start (campus time)<input required type="time" value={start} onChange={e=>{setStart(e.target.value);reset();}}/></label>
    <label>Actual end (campus time)<input required type="time" value={end} onChange={e=>{setEnd(e.target.value);reset();}}/></label>
   </div>
   {driver&&<p><strong>Driving:</strong> {chosen.find(r=>r.id===driver)?.name} · {hours.toFixed(2)} h<br/><strong>Observation only:</strong> {chosen.filter(r=>r.id!==driver).map(r=>r.name).join(', ')||'None'} · {hours.toFixed(2)} h each</p>}
   <label>Route, actual instruction or supporting log notes<textarea required maxLength={1000} value={notes} onChange={e=>{setNotes(e.target.value);reset();}}/></label>
   <label className="checkboxlabel"><input type="checkbox" checked={attested} onChange={e=>setAttested(e.target.checked)}/>I confirm these students, actual driving and observation times, instructor and truck. Breaks and non-training time are excluded.</label>
   <div className="reportactions"><button className="primary" disabled={busy||!canSave}>Save road interval</button><button type="button" disabled={busy} onClick={()=>void saveMany([])}>Refresh training records</button></div>
  </form>
  {message&&<p className="notice" role="status">{message}</p>}
  <h3>Saved road intervals · {date}</h3>
  {!saved.length&&<p className="muted">No road intervals entered from this panel.</p>}
  {saved.map(x=><p key={x.id}><strong>{x.student}</strong> · {x.start}–{x.end} · {x.mode} · {x.hours} h · {x.instructor} · {records.find(r=>r.id===x.unitId)?.name||'Recorded truck'}</p>)}
  <p className="muted">These entries post to the student’s existing Road training record. Correct them using the existing Attendance correction workflow, not by entering the same time again.</p>
 </section>;
}
