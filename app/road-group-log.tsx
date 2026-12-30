import {useRef,useState} from 'react';
import {activeSessions,duration,type RecordData as R} from '../lib/training';
import {fieldClock,fieldInterval,fieldZone} from '../lib/field-time';
import {roadGroupEligible,roadGroupSession,roadGroupSource} from '../lib/road-group';
import {yardInstructor} from '../lib/yard-rotation';
import {campusOf} from '../lib/enterprise';
import {crewStudentIssue} from '../lib/field-crew';

type Props={saveError?:string;crew?:R;campus:R;records:R[];role:string;signedInId?:string;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>};
export default function RoadGroupLog({saveError,crew,campus,records,role,signedInId,busy,saveMany}:Props){
 const clock=fieldClock(new Date().toISOString(),fieldZone(records,campus.id));
 const [date,setDate]=useState(clock.date),[employee,setEmployee]=useState(crew?.employeeId||signedInId||''),[unit,setUnit]=useState(crew?.unitId||'');
 const [group,setGroup]=useState<string[]>(crew?.studentIds||[]),[driver,setDriver]=useState(crew?.roadDriverId||''),[start,setStart]=useState(''),[end,setEnd]=useState('');
 const [studentSearch,setStudentSearch]=useState('');
 const attempt=useRef<{key:string;groupId:string;ids:Record<string,string>}|null>(null);
 const savingLock=useRef(false);const [saving,setSaving]=useState(false),[refreshing,setRefreshing]=useState(false);
 const [editParticipants,setEditParticipants]=useState(!crew);
 const [notes,setNotes]=useState(crew?.roadNotes||''),[attested,setAttested]=useState(false),[message,setMessage]=useState('');
 const instructors=records.filter(r=>yardInstructor(r,campus.id)&&(role!=='Instructor'||r.id===signedInId));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&(r.status==='Ready'||date<clock.date));
 const campusStudents=records.filter(r=>r.kind==='students'&&campusOf(r,records)===campus.id).sort((a,b)=>a.name.localeCompare(b.name));
 const eligibility=(s:R)=>crewStudentIssue(s,records,campus.id,date,'Road',employee,unit)||(!roadGroupEligible(s,records,campus.id,date)?'Review student eligibility':'');
 const eligible=campusStudents.filter(s=>!eligibility(s));
 const chosen=eligible.filter(r=>group.includes(r.id)),staff=instructors.find(r=>r.id===employee),truck=trucks.find(r=>r.id===unit);
 const hours=start&&end?duration(start,end,0):0;
 const actualInterval=!!(start&&end&&fieldInterval(date,start,end,fieldZone(records,campus.id),new Date().toISOString()));
 const canSave=actualInterval&&!!staff&&!!truck&&group.length===chosen.length&&chosen.some(r=>r.id===driver)&&start<end&&hours>0&&hours<=12&&date<=clock.date&&notes.trim()&&attested;
 const reset=()=>{setAttested(false);setMessage('');};
 function roster(studentId:string,checked:boolean){setGroup(old=>checked?[...old,studentId]:old.filter(id=>id!==studentId));if(!checked&&driver===studentId)setDriver('');reset();}
 async function book(){
  if(!canSave||!staff||!truck||busy||savingLock.current)return;
  const key=JSON.stringify([date,start,end,employee,unit,driver,[...group].sort(),notes.trim()]);
  if(!attempt.current||attempt.current.key!==key)attempt.current={key,groupId:crypto.randomUUID(),ids:Object.fromEntries(chosen.map(s=>[s.id,crypto.randomUUID()]))};
  const {groupId,ids}=attempt.current;
  // If refreshing after an interrupted request already found this exact group,
  // never submit it again.
  const already=chosen.every(s=>s.sessions?.some((x:any)=>x.id===ids[s.id]&&x.roadGroupId===groupId));
  const complete=()=>{setMessage('Road interval saved and verified: '+chosen.find(r=>r.id===driver)?.name+' drove; '+(chosen.length-1)+' student(s) observed.');setStart(end);setEnd('');setDriver('');setAttested(false);setNotes('');attempt.current=null;};
  if(already){complete();return;}
  savingLock.current=true;setSaving(true);setMessage('Saving and verifying this road interval…');
  const rows=chosen.map(s=>({...s,sessions:[...(s.sessions||[]),roadGroupSession({id:ids[s.id],groupId,date,start,end,driver:s.id===driver,instructor:staff,truck,notes:notes.trim()})]}));
  try{if(await saveMany(rows))complete();else setMessage('Save not confirmed. Your interval is retained. Review the error below; refresh training records before retrying if the response was interrupted.');}
  catch{setMessage('Save not confirmed. Refresh training records and check the interval before retrying. Your inputs are retained.');}
  finally{savingLock.current=false;setSaving(false);}
 }
 async function refresh(){
  if(busy||savingLock.current)return;setRefreshing(true);
  try{setMessage(await saveMany([])?'Training records refreshed. Check the saved intervals below before retrying.':'Refresh failed. Review the connection error below.');}finally{setRefreshing(false);}
 }
 const saved=records.filter(r=>r.kind==='students'&&r.campusId===campus.id).flatMap(s=>activeSessions(s).filter((x:any)=>x.source===roadGroupSource&&x.date===date&&(!crew||x.unitId===unit)).map((x:any)=>({student:s.name,...x}))).sort((a,b)=>String(a.start).localeCompare(String(b.start)));
 return <section className="panel" id="road-group-form" aria-label="Road group logging">
  <div className="sectionhead"><div><h2>{crew?records.find(r=>r.id===unit)?.name+' · Road driving & observation':'Road driving & observation'}</h2><p className="muted">Record the road truck independently of the yard. Choose the students who actually rode together, then log one completed interval for each actual driver. Others receive observation only.</p></div></div>
  <form onSubmit={e=>{e.preventDefault();void book();}}>
   <div className="formgrid">
    <label>Road training date<input type="date" required max={clock.date} value={date} onChange={e=>{setDate(e.target.value);setGroup(crew?.studentIds||[]);setDriver('');reset();}}/></label>
    <label>Road instructor<select required disabled={!!crew} value={staff?.id||''} onChange={e=>{setEmployee(e.target.value);reset();}}><option value="">Choose actual instructor</option>{instructors.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Road truck<select required disabled={!!crew} value={truck?.id||''} onChange={e=>{setUnit(e.target.value);reset();}}><option value="">Choose actual truck</option>{trucks.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
   </div>
   <fieldset><legend>Students in the road truck</legend>
    {crew&&!editParticipants&&<div className="truck-roster-names">{campusStudents.filter(s=>group.includes(s.id)).map(s=><span key={s.id}>{s.name}{eligibility(s)&&<small> · {eligibility(s)}</small>}</span>)}</div>}
    {crew&&<button type="button" onClick={()=>setEditParticipants(x=>!x)}>{editParticipants?'Done selecting participants':'Change participants'}</button>}
    {editParticipants&&<><label>Search road students<input value={studentSearch} onChange={e=>setStudentSearch(e.target.value)} placeholder="Name or student number"/></label>
    <div className="field-crew-picker">{campusStudents.filter(s=>group.includes(s.id)||[s.name,s.studentNumber,s.studentId,s.id].some(x=>String(x||'').toLowerCase().includes(studentSearch.trim().toLowerCase()))).map(s=><label className="field-crew-person" key={s.id}><input type="checkbox" checked={group.includes(s.id)} disabled={!group.includes(s.id)&&!!eligibility(s)} onChange={e=>roster(s.id,e.target.checked)}/><span>{s.name}{eligibility(s)&&<small>{eligibility(s)}</small>}</span></label>)}</div></>}
    {group.some(id=>!eligible.some(s=>s.id===id))&&<p className="notice">One or more selected students cannot receive road credit. Review their eligibility or deselect them before saving.</p>}{!eligible.length&&<p>Choose an instructor and truck, then review the student eligibility messages above.</p>}
   </fieldset>
   <div className="formgrid">
    <label>Actual student driver<select required value={driver} onChange={e=>{setDriver(e.target.value);reset();}}><option value="">Choose the student who drove</option>{chosen.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label>
    <label>Actual start (campus time)<input required type="time" value={start} onChange={e=>{setStart(e.target.value);reset();}}/></label>
    <label>Actual end (campus time)<input required type="time" value={end} onChange={e=>{setEnd(e.target.value);reset();}}/></label>
   </div>
   {start&&end&&!actualInterval&&<p className="notice">Enter a completed interval (the end cannot be in the future, and the interval must be no longer than 12 hours).</p>}
   {driver&&<p><strong>Driving:</strong> {chosen.find(r=>r.id===driver)?.name} · {hours.toFixed(2)} h<br/><strong>Observation only:</strong> {chosen.filter(r=>r.id!==driver).map(r=>r.name).join(', ')||'None'} · {hours.toFixed(2)} h each</p>}
   <label>Route, actual instruction or supporting log notes<textarea required maxLength={1000} value={notes} onChange={e=>{setNotes(e.target.value);reset();}}/></label>
   <label className="checkboxlabel"><input type="checkbox" checked={attested} onChange={e=>setAttested(e.target.checked)}/>I confirm these students, actual driving and observation times, instructor and truck. Breaks and non-training time are excluded.</label>
   <div className="reportactions"><button type="submit" className="primary" disabled={busy||saving||!canSave}>{saving?'Saving road interval…':'Save road interval'}</button><button type="button" disabled={busy||saving||refreshing} onClick={()=>void refresh()}>{refreshing?'Refreshing training records…':'Refresh training records'}</button></div>
  </form>
  {message&&<p className="notice" role="status">{message}</p>}{saveError&&message&&!saving&&<p className="error" role="alert">{saveError}</p>}
  <h3>Saved road intervals · {date}</h3>
  {!saved.length&&<p className="muted">No road intervals entered from this panel.</p>}
  {saved.map(x=><p key={x.id}><strong>{x.student}</strong> · {x.start}–{x.end} · {x.mode} · {x.hours} h · {x.instructor} · {records.find(r=>r.id===x.unitId)?.name||'Recorded truck'}{x.notes?' · '+x.notes:''}</p>)}
  <p className="muted">These entries post to the student’s existing Road training record. Correct them using the existing Attendance correction workflow, not by entering the same time again.</p>
 </section>;
}
