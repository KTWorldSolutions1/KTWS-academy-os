import {useState} from 'react';
import {campusOf} from '../lib/enterprise';
import {crewId,crewKind,crewStaff,crewStudentIssue} from '../lib/field-crew';
import {fieldClock,fieldZone} from '../lib/field-time';
import type {RecordData as R} from '../lib/training';

type Props={campus:R;records:R[];role:string;signedInId?:string;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>;onYard:(crew:R)=>void;onRoad:(crew:R)=>void};
export default function FieldCrews(props:Props){
 const {campus,records,busy,saveMany}=props;
 const date=fieldClock(new Date().toISOString(),fieldZone(records,campus.id)).date;
 const crews=records.filter(r=>r.kind===crewKind&&r.campusId===campus.id&&(r.date===date||r.status==='Active'));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&(r.status==='Ready'||crews.some(x=>x.unitId===r.id)));
 return <section className="panel" aria-label="Truck command board">
  <div className="sectionhead"><div><h2>Truck command board</h2><p className="muted">Assign the students, activity and instructor to each truck independently. Starting a truck only marks it operational; it does not log attendance or driving hours.</p></div><button disabled={busy} onClick={()=>void saveMany([])}>Refresh trucks</button></div>
  <p><strong>{crews.filter(r=>r.status==='Active').length} active truck assignments</strong> · {trucks.length} available or assigned trucks</p>
  <div className="field-crew-grid">{trucks.map(truck=>{
   const prior=crews.find(c=>c.unitId===truck.id&&c.status==='Active')||crews.find(c=>c.id===crewId(campus.id,truck.id,date));
   const live=records.filter(r=>r.kind==='yard-turns'&&r.campusId===campus.id&&r.unitId===truck.id&&r.status==='In progress');
   return <CrewCard key={truck.id+':'+(prior?.id||date)+':'+(prior?.revision||0)} {...props} truck={truck} prior={prior} day={date} live={live}/>;
  })}</div>
  {!trucks.length&&<p>No ready campus trucks. Review Fleet status.</p>}
 </section>;
}
function CrewCard({campus,records,role,signedInId,busy,saveMany,onYard,onRoad,truck,prior,day,live}:Props&{truck:R;prior?:R;day:string;live:R[]}){
 const [phase,setPhase]=useState(prior?.phase||'Yard');
 const [employee,setEmployee]=useState(prior?.employeeId||live[0]?.employeeId||signedInId||'');
 const [ids,setIds]=useState<string[]>(prior?.studentIds||Array.from(new Set(live.map(r=>r.studentId))));
 const [search,setSearch]=useState(''),[message,setMessage]=useState('');
 const [rosterOpen,setRosterOpen]=useState(false);
 const crewDate=prior?.date||day,active=prior?.status==='Active',expired=crewDate!==day;
 const instructors=records.filter(r=>crewStaff(r,campus.id));
 const canEdit=role!=='Instructor'||!!signedInId&&(!prior||prior.employeeId===signedInId);
 const teachers=instructors.filter(r=>role!=='Instructor'||r.id===signedInId||r.id===prior?.employeeId);
 const studentList=records.filter(s=>s.kind==='students'&&campusOf(s,records)===campus.id).sort((a,b)=>a.name.localeCompare(b.name));
 const names=(id:string)=>records.find(r=>r.id===id)?.name||'Former assignment';
 const issue=(s:R)=>crewStudentIssue(s,records,campus.id,crewDate,phase,employee,truck.id);
 const other=(sid:string)=>records.find(r=>r.kind===crewKind&&r.status==='Active'&&r.campusId===campus.id&&r.unitId!==truck.id&&r.studentIds?.includes(sid));
 const blocks=records.filter(r=>r.kind==='training-assignments'&&r.campusId===campus.id&&r.date===crewDate&&r.phase===phase&&r.unitId===truck.id&&(!employee||r.employeeId===employee)&&['Planned','Confirmed'].includes(r.status));
 function toggle(sid:string){setIds(old=>old.includes(sid)?old.filter(x=>x!==sid):[...old,sid]);}
 function row(status:string):R{return {...prior,id:crewId(campus.id,truck.id,crewDate),kind:crewKind,name:truck.name+' '+phase+' crew',campusId:campus.id,unitId:truck.id,date:crewDate,phase,employeeId:employee,studentIds:ids,status};}
 const dirty=!prior||phase!==prior.phase||employee!==prior.employeeId||JSON.stringify(ids)!==JSON.stringify(prior.studentIds);
 async function save(status:string){
  setMessage('');
  if(!await saveMany([status==='Ended'&&prior?{...prior,status}:row(status)]))setMessage('Not saved. Review the workspace error. Your selections are retained.');
 }
 return <article className="field-crew-card">
  <div className="sectionhead"><h3>{truck.name}</h3><strong className={active||live.length?'field-crew-active':''}>{active?'Active · '+prior!.phase:live.length?'Yard turn active':prior?.status==='Ended'?'Ended':prior?'Planned':'Not assigned'}</strong></div>
  {active&&<p className="muted">Started {fieldClock(prior!.startedAt,fieldZone(records,campus.id)).time} · {crewDate}</p>}
  {live.map(r=><p key={r.id}><strong>Current yard turn:</strong> {names(r.studentId)} · {r.activity}</p>)}
  {!canEdit&&<p className="muted">Assigned to {names(prior!.employeeId)}. Only that instructor or management may update this truck.</p>}
  <div className="formgrid">
   <label>Training type<select aria-label={truck.name+' training type'} value={phase} disabled={!canEdit||active||expired||busy} onChange={e=>setPhase(e.target.value)}><option>Yard</option><option>Road</option></select></label>
   <label>Assigned instructor<select aria-label={truck.name+' instructor'} value={employee} disabled={!canEdit||active||expired||busy} onChange={e=>setEmployee(e.target.value)}><option value="">Choose instructor</option>{teachers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  </div>
  <h4>Assigned students ({ids.length})</h4>
  {!ids.length&&<p className="muted">No students assigned.</p>}
  {ids.map(sid=>{const student=studentList.find(s=>s.id===sid);const caution=student?issue(student):'Student no longer at this campus';return <div className="field-crew-person" key={sid}><div><strong>{names(sid)}</strong>{caution&&<div className="muted">Roster only · {caution}</div>}</div><button type="button" disabled={!canEdit||expired||busy} onClick={()=>toggle(sid)}>Remove</button></div>;})}
  {canEdit&&!expired&&<><div className="reportactions"><button type="button" aria-expanded={rosterOpen} onClick={()=>setRosterOpen(!rosterOpen)}>{rosterOpen?'Close student selector':'+ Add Student'}</button>{!!blocks.length&&<button type="button" disabled={busy} onClick={()=>setIds(old=>Array.from(new Set([...old,...blocks.map(b=>b.studentId)].filter(sid=>studentList.some(s=>s.id===sid)))))}>Select scheduled students ({new Set(blocks.map(b=>b.studentId)).size})</button>}</div>
  {rosterOpen&&<><label>Search all campus students<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or student number"/></label><div className="field-crew-picker">{studentList.filter(s=>[s.name,s.studentNumber,s.studentId,s.id].some(x=>String(x||'').toLowerCase().includes(search.trim().toLowerCase()))).map(s=><label key={s.id} className="field-crew-person"><input type="checkbox" checked={ids.includes(s.id)} disabled={busy||!ids.includes(s.id)&&!!other(s.id)} onChange={()=>toggle(s.id)}/><span>{s.name} · {s.status}{other(s.id)?<small>Assigned to {names(other(s.id)!.unitId)}</small>:issue(s)?<small>Roster only · {issue(s)}</small>:null}</span></label>)}</div></>}
  </>}
  <div className="reportactions">
   {canEdit&&!expired&&<button disabled={busy||!employee||!dirty||active&&!ids.length} onClick={()=>void save(active?'Active':'Planned')}>Save roster</button>}
   {canEdit&&!active&&!expired&&<button className="primary" disabled={busy||!ids.length||!employee} onClick={()=>void save('Active')}>Start truck</button>}
   {canEdit&&active&&<button className="primary" disabled={busy} onClick={()=>void save('Ended')}>End truck</button>}
   {canEdit&&prior&&!dirty&&!expired&&prior.status!=='Ended'&&<button disabled={busy} onClick={()=>phase==='Yard'?onYard(prior):onRoad(prior)}>{phase==='Yard'?'Manage yard turns':'Record road interval'}</button>}
  </div>
  {message&&<p role="status">{message}</p>}
 </article>;
}
