import {useState} from 'react';
import {campusOf} from '../lib/enterprise';
import {crewId,crewKind,crewStaff,crewStudentIssue,supplementalFieldWindows} from '../lib/field-crew';
import {fieldClock,fieldZone} from '../lib/field-time';
import {activeSessions,type RecordData as R} from '../lib/training';
import {yardActivities} from '../lib/yard-rotation';
import {roadGroupSource} from '../lib/road-group';
import {groupScheduleRows} from '../lib/training-schedule-builder';

type Props={campus:R;records:R[];role:string;signedInId?:string;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>;onYard:(crew:R)=>void;onRoad:(crew:R)=>void;selectedTruck?:string;focusTruck?:string;now:number;campuses?:R[];onCampusChange?:(id:string)=>void};
export default function FieldCrews(props:Props){
 const {campus,records,busy,saveMany,now}=props;
 const date=fieldClock(new Date(now).toISOString(),fieldZone(records,campus.id)).date;
 const crews=records.filter(r=>r.kind===crewKind&&r.campusId===campus.id&&(r.date===date||r.status==='Active'));
 const turns=records.filter(r=>r.kind==='yard-turns'&&r.campusId===campus.id&&(r.date===date||r.status==='In progress'));
 const trucks=records.filter(r=>r.kind==='fleet'&&r.campusId===campus.id&&(r.status==='Ready'||crews.some(x=>x.unitId===r.id)||turns.some(x=>x.unitId===r.id&&x.status==='In progress')));
 const cards=trucks.filter(t=>!props.focusTruck||t.id===props.focusTruck).map(truck=>({truck,prior:crews.find(c=>c.unitId===truck.id&&c.status==='Active')||crews.find(c=>c.id===crewId(campus.id,truck.id,date)),turns:turns.filter(r=>r.unitId===truck.id)}));
 const active=cards.filter(c=>c.prior?.status==='Active'||c.turns.some(r=>r.status==='In progress'));
 const planned=cards.filter(c=>!active.includes(c)&&(c.prior?.status==='Planned'||c.turns.some(r=>r.status==='Queued')||records.some(r=>r.kind==='training-assignments'&&r.campusId===campus.id&&r.date===date&&r.unitId===c.truck.id&&r.status==='Confirmed')));
 const idle=cards.filter(c=>!active.includes(c)&&!planned.includes(c));
 const render=(c:typeof cards[number])=><CrewCard key={c.truck.id+':'+(c.prior?.id||date)+':'+(c.prior?.revision||0)} {...props} truck={c.truck} prior={c.prior} day={date} turns={c.turns}/>;
 return <section className="panel truck-board" aria-label="Truck command board">
  <div className="truck-board-header"><div><h2>{props.focusTruck?"Selected truck":"Truck command board"}</h2><p className="muted">{campus.name} · {date}</p></div><div className="truck-board-controls">{!props.focusTruck&&(props.campuses?.length||0)>1&&<label>Training campus<select value={campus.id} onChange={e=>props.onCampusChange?.(e.target.value)}>{props.campuses!.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}<button disabled={busy} onClick={()=>void saveMany([])}>Refresh trucks</button></div></div>
  {!props.focusTruck&&<div className="truck-board-stats" aria-label="Truck availability">
   <div><strong>{active.filter(c=>c.prior?.phase!=='Road').length}</strong><span>On yard</span></div>
   <div><strong>{active.filter(c=>c.prior?.phase==='Road').length}</strong><span>On road</span></div>
   <div><strong>{planned.length+idle.filter(c=>c.truck.status==='Ready').length}</strong><span>Available / planned</span></div>
  </div>}
  <div className="truck-board-heading"><h3>Active trucks</h3><span>{active.length} operating</span></div>
  {active.length?<div className="field-crew-grid">{active.map(render)}</div>:<p className="muted">No active trucks. Assign an available truck below to get started.</p>}
  {!!planned.length&&<><div className="truck-board-heading"><h3>Planned trucks</h3></div><div className="field-crew-grid">{planned.map(render)}</div></>}
  {!!idle.length&&<details className="truck-idle" open={!active.length&&!planned.length||undefined}><summary>Available &amp; ended trucks ({idle.length})</summary><div className="field-crew-grid">{idle.map(render)}</div></details>}
  {!trucks.length&&<p>No ready campus trucks. Review Fleet status.</p>}
 </section>;
}
function CrewCard({campus,records,role,signedInId,busy,saveMany,onYard,onRoad,truck,prior,day,turns,selectedTruck,focusTruck,now}:Props&{truck:R;prior?:R;day:string;turns:R[]}){
 const live=turns.filter(r=>r.status==='In progress');
 const queued=turns.filter(r=>r.status==='Queued').sort((a,b)=>String(a.queuedAt).localeCompare(String(b.queuedAt)));
 const [phase,setPhase]=useState(prior?.phase||'Yard');
 const [employee,setEmployee]=useState(prior?.employeeId||live[0]?.employeeId||queued[0]?.employeeId||signedInId||'');
 const [ids,setIds]=useState<string[]>(prior?.studentIds||Array.from(new Set([...live,...queued].map(r=>r.studentId))));
 const [search,setSearch]=useState(''),[message,setMessage]=useState('');
 const [editing,setEditing]=useState(!!focusTruck&&prior?.status!=='Active');
 const [student,setStudent]=useState(''),[activity,setActivity]=useState(''),[participation,setParticipation]=useState('Driving'),[note,setNote]=useState('');
 const [coach,setCoach]=useState<Record<string,string>>({});
 const [driver,setDriver]=useState(prior?.roadDriverId||''),[roadNotes,setRoadNotes]=useState(prior?.roadNotes||'');
 const crewDate=prior?.date||day,active=prior?.status==='Active',expired=crewDate!==day;
 const instructors=records.filter(r=>crewStaff(r,campus.id));
 const canEdit=role!=='Instructor'||!!signedInId&&(!prior||prior.employeeId===signedInId);
 const teachers=instructors.filter(r=>role!=='Instructor'||r.id===signedInId||r.id===prior?.employeeId);
 const studentList=records.filter(s=>s.kind==='students'&&campusOf(s,records)===campus.id).sort((a,b)=>a.name.localeCompare(b.name));
 const names=(id:string)=>records.find(r=>r.id===id)?.name||'Former assignment';
 const issue=(s:R)=>crewStudentIssue(s,records,campus.id,crewDate,phase,employee,truck.id);
 const other=(sid:string)=>records.find(r=>r.kind===crewKind&&r.status==='Active'&&r.campusId===campus.id&&r.unitId!==truck.id&&r.studentIds?.includes(sid));
 const canTransfer=(sid:string)=>{const source=other(sid);return !source||['Owner','Regional admin','Campus manager'].includes(role)&&source.date===crewDate&&!records.some(r=>r.kind==='yard-turns'&&r.status==='In progress'&&r.studentId===sid&&r.campusId===campus.id);};
 const groupIds=studentList.filter(s=>supplementalFieldWindows(s,records,campus.id,crewDate,phase,employee,truck.id).length&&!other(s.id)).map(s=>s.id);
 const publishedBlocks=groupScheduleRows(records.filter(r=>r.kind==='training-assignments'&&r.campusId===campus.id&&r.date===day&&r.unitId===truck.id&&r.status==='Confirmed'&&['Yard','Road'].includes(r.phase)&&(!signedInId||role!=='Instructor'||r.employeeId===signedInId)));
 const blocks=records.filter(r=>r.kind==='training-assignments'&&r.campusId===campus.id&&r.date===crewDate&&r.phase===phase&&r.unitId===truck.id&&(!employee||r.employeeId===employee)&&r.status==='Confirmed');
 const roadEntries=studentList.flatMap(s=>activeSessions(s).filter((x:any)=>x.source===roadGroupSource&&x.date===day&&x.unitId===truck.id&&x.studentOperatedVehicle).map((x:any)=>({...x,student:s.name}))).sort((a,b)=>String(b.end).localeCompare(String(a.end)));
 const lastRoad=roadEntries[0];
 const finished=turns.filter(r=>r.status==='Completed').length;
 const shownIds=prior?.studentIds||Array.from(new Set([...live,...queued].map(r=>r.studentId)));
 const shownEmployee=prior?.employeeId||live[0]?.employeeId||queued[0]?.employeeId;
 const shownPhase=prior?.phase||'Yard';
 const rosterOnly=shownIds.filter((sid:string)=>{const s=studentList.find(x=>x.id===sid);return !s||crewStudentIssue(s,records,campus.id,crewDate,shownPhase,shownEmployee||'',truck.id);});
 const running=active||live.length>0;
 const status=running?'Active':prior?.status==='Ended'?'Ended':prior||queued.length||publishedBlocks.length?'Planned':truck.status==='Ready'?'Available':truck.status;
 const canOpen=canEdit&&(!expired||live.length>0)&&!!shownEmployee&&((prior&&prior.status!=='Ended')||live.length||queued.length);
 function toggle(sid:string){setIds(old=>old.includes(sid)?old.filter(x=>x!==sid):[...old,sid]);}
 function row(status:string):R{return {...prior,id:crewId(campus.id,truck.id,crewDate),kind:crewKind,name:truck.name+' '+phase+' crew',campusId:campus.id,unitId:truck.id,date:crewDate,phase,employeeId:employee,studentIds:ids,status,...(phase==='Road'?{roadDriverId:ids.includes(driver)?driver:'',roadNotes}:{roadDriverId:'',roadNotes:''})};}
 function reset(){setPhase(shownPhase);setEmployee(shownEmployee||signedInId||'');setIds(shownIds);setSearch('');setMessage('');setEditing(false);}
 const dirty=!prior||phase!==prior.phase||employee!==prior.employeeId||JSON.stringify(ids)!==JSON.stringify(prior.studentIds);
 async function save(status:string){
  setMessage('');
  const target=status==='Ended'&&prior?{...prior,status}:row(status);
  const moves=status==='Active'?ids.filter(sid=>other(sid)):[];
  if(moves.some(sid=>!canTransfer(sid))){setMessage('Finish active turns and have campus management move students from their current trucks.');return;}
  if(moves.length&&!window.confirm('Move '+moves.map(names).join(', ')+' to '+truck.name+'? Confirm their prior activities have ended and actual completed road intervals are recorded. Waiting yard turns for these students will be cancelled; no hours are added.'))return;
  const sources=[...new Map(moves.map(sid=>{const source=other(sid)!;return [source.id,source]})).values()];
  const changes=sources.map(source=>{const remaining=source.studentIds.filter((sid:string)=>!moves.includes(sid));return remaining.length?{...source,studentIds:remaining,roadDriverId:remaining.includes(source.roadDriverId)?source.roadDriverId:'',roadNotes:remaining.includes(source.roadDriverId)?source.roadNotes:''}:{...source,status:'Ended'};});
  const queuedMoves=records.filter(r=>r.kind==='yard-turns'&&r.campusId===campus.id&&r.status==='Queued'&&moves.includes(r.studentId)&&sources.some(c=>c.unitId===r.unitId)).map(r=>({...r,status:'Cancelled'}));
  if(await saveMany([...queuedMoves,...changes,target]))setEditing(false);
  else setMessage('Not saved. Review the workspace error. Your selections are retained.');
 }
 async function startStudent(){
  if(!prior||!active||shownPhase!=='Yard'||!student||!activity||expired)return;
  const s=studentList.find(x=>x.id===student);
  if(!s||rosterOnly.includes(student)||turns.some(x=>x.studentId===student&&['Queued','In progress'].includes(x.status)))return;
  const ok=await saveMany([{id:crypto.randomUUID(),kind:'yard-turns',name:s.name+' · '+activity,campusId:campus.id,date:crewDate,employeeId:shownEmployee,unitId:truck.id,studentId:student,activity,mode:activity==='Pre-trip inspection'?'Pre-trip':participation,status:'In progress',notes:note}]);
  if(ok){setStudent('');setActivity('');setNote('');setMessage('Individual turn started.');}else setMessage('Turn not started. Check the workspace warning.');
 }
 async function updateTurn(r:R,end:boolean){
  const ok=await saveMany([{...r,status:end?'Completed':'In progress',notes:coach[r.id]??r.notes??''}]);
  if(ok){setCoach(old=>{const next={...old};delete next[r.id];return next;});setMessage(end?'Turn completed.':'Coaching note saved.');}else setMessage('Not saved. Refresh and review the warning.');
 }
 async function saveRoadActivity(){
  if(!prior||!active)return;
  setMessage(await saveMany([{...prior,roadDriverId:driver,roadNotes:roadNotes}])?'Current road activity saved. No time credited until the actual interval is recorded.':'Not saved. Review the warning.');
 }
 async function switchActivity(){
  if(!prior||!active||expired||!canEdit||busy||live.length)return;
  const next=shownPhase==='Yard'?'Road':'Yard';
  const warning=shownPhase==='Road'?'Confirm the truck is parked and completed road driving and observation intervals have been recorded. The current driver is cleared.':'Confirm yard activities have ended.'+(queued.length?' Waiting yard turns will remain queued for later.':'');
  if(!window.confirm('Switch '+truck.name+' to '+next+' training? '+warning+' The instructor and roster stay assigned; no hours are added.'))return;
  const updated={...prior,phase:next,roadDriverId:'',roadNotes:'',switchActivity:true};
  if(await saveMany([updated])){
   if(focusTruck)(next==='Yard'?onYard:onRoad)(updated);
   setMessage(truck.name+' switched to '+next.toLowerCase()+' training.');
  }else setMessage('Activity was not switched. Review the warning and refresh.');
 }
 function open(){const record=prior||row('Planned');shownPhase==='Yard'?onYard(record):onRoad(record);}
 const elapsed=(r:R)=>{const seconds=Math.max(0,Math.floor((now-Date.parse(r.startedAt))/1000));return Number.isFinite(seconds)?(seconds>=3600?Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m':Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s'):'—';};
 return <article className={'field-crew-card truck-card '+(shownPhase==='Road'?'truck-card-road':'truck-card-yard')+(selectedTruck===truck.id?' truck-card-selected':'')} aria-label={truck.name+' truck'}>
  <div className="truck-card-head"><div><h3>{truck.name}</h3><span className="truck-type">{shownPhase==='Road'?'Road training':'Yard training'}</span></div><span className={'truck-status '+(running?'truck-status-active':'')}>{status}</span></div>
  {!!publishedBlocks.length&&<details open={!running||undefined}><summary>Published training blocks ({publishedBlocks.length})</summary>{publishedBlocks.map(g=><div className="reportrow" key={g[0].trainingGroupId||g[0].id}><div><b>{g[0].start}–{g[0].end} · {g[0].phase}</b><small>{names(g[0].employeeId)} · {g.map(r=>names(r.studentId)).join(', ')}</small></div>{canEdit&&!active&&!expired&&<button disabled={busy||g.some(r=>other(r.studentId))} onClick={()=>{setPhase(g[0].phase);setEmployee(g[0].employeeId);setIds(g.map(r=>r.studentId));setEditing(true);setMessage('Published roster loaded. Review and save it before starting the truck.');}}>Load block</button>}</div>)}</details>}
 <div className="truck-card-meta"><span><strong>{shownEmployee?names(shownEmployee):'No instructor assigned'}</strong></span><span>{shownIds.length} student{shownIds.length===1?'':'s'}</span></div>
  {running&&active&&<p className="truck-started">Activity started at {fieldClock(prior!.startedAt,fieldZone(records,campus.id)).time.slice(0,5)}{expired?' · '+crewDate:''}</p>}
  {(running||status==='Planned')&&<div className="truck-activity">
   {shownPhase==='Yard'?<><span className="truck-activity-label">Yard turns</span>{live.length?live.map(r=><div key={r.id} className="truck-live-turn"><div><strong>{names(r.studentId)}</strong><span>{r.activity} · {r.mode}{r.date!==day?' · Prior day — review':''}</span></div><strong className="truck-time">{elapsed(r)}</strong></div>):<p>{queued.length?'Waiting to start':'No turn in progress'}</p>}<div className="truck-activity-footer"><span>{queued.length} waiting · {finished} completed</span>{queued[0]&&<span>Next: {names(queued[0].studentId)}</span>}</div></>:<><span className="truck-activity-label">Road log</span>{lastRoad?<><strong>{lastRoad.student}</strong><p>Last recorded driver · {lastRoad.start}–{lastRoad.end}</p></>:<p>No driving interval recorded today</p>}{prior?.roadDriverId&&<p><strong>Current road driver:</strong> {names(prior.roadDriverId)}{prior.roadNotes&&<> · {prior.roadNotes}</>}</p>}<div className="truck-activity-footer">{roadEntries.length} completed driving intervals</div></>}
  </div>}
  {!!shownIds.length&&<div className="truck-roster"><span className="truck-activity-label">Students assigned</span><div className="truck-roster-names">{shownIds.map((sid:string)=><span key={sid}>{names(sid)}{rosterOnly.includes(sid)&&<small title="Review training eligibility"> · Review</small>}</span>)}</div></div>}
  {!!rosterOnly.length&&<p className="truck-eligibility">{rosterOnly.length} roster-only · review eligibility in Edit roster before recording training.</p>}
  {!canEdit&&<p className="muted">Managed by the assigned instructor or campus management.</p>}
  {!editing&&<div className="truck-card-actions">
   {canOpen&&!focusTruck&&<button className="primary" disabled={busy} onClick={open}>{shownPhase==='Yard'?'Manage yard turns':'Record road interval'}</button>}
   {canEdit&&!expired&&<button type="button" disabled={busy} onClick={()=>setEditing(true)}>{prior||shownIds.length?'Edit roster':'Assign truck'}</button>}
   {canEdit&&active&&!expired&&<button type="button" disabled={busy||live.length>0} title={live.length?'Finish active yard turns first':undefined} onClick={()=>void switchActivity()}>Switch Activity → {shownPhase==='Yard'?'Road':'Yard'}</button>}
   {canEdit&&active&&<button type="button" disabled={busy} onClick={()=>void save('Ended')}>End truck</button>}
   {canEdit&&active&&shownPhase==='Yard'&&live.length>0&&<small className="muted">End active turns before switching activity.</small>}
  </div>}
  {!editing&&canEdit&&active&&!expired&&shownPhase==='Yard'&&<div className="truck-edit" aria-label={truck.name+' individual training'}>
   {live.map(r=><div key={r.id}><label>Coaching note · {names(r.studentId)}<textarea rows={2} maxLength={2000} value={coach[r.id]??r.notes??''} onChange={e=>setCoach({...coach,[r.id]:e.target.value})}/></label><div className="reportactions"><button disabled={busy} onClick={()=>void updateTurn(r,false)}>Save note</button><button className="primary" disabled={busy} onClick={()=>void updateTurn(r,true)}>End turn · {names(r.studentId)}</button><button disabled={busy} onClick={()=>void saveMany([{...r,status:'Cancelled'}])}>Cancel turn</button></div></div>)}
   {queued.length>0&&<div className="reportactions">{queued.map(r=><button key={r.id} disabled={busy||live.some(x=>x.studentId===r.studentId||x.mode!=='Observing'&&r.mode!=='Observing')} onClick={()=>void saveMany([{...r,status:'In progress'}])}>Start {names(r.studentId)} · {r.activity}</button>)}{queued.filter(x=>x.mode==='Pre-trip').length>1&&<button disabled={busy||live.some(x=>x.mode==='Driving')} onClick={()=>void saveMany(queued.filter(x=>x.mode==='Pre-trip').map(x=>({...x,status:'In progress'})))}>Start group pre-trip</button>}{queued.map(r=><button key={r.id+':cancel'} disabled={busy} onClick={()=>void saveMany([{...r,status:'Cancelled'}])}>Cancel {names(r.studentId)}</button>)}</div>}
   <details open={!!focusTruck&&!live.length&&!queued.length||undefined}><summary>Start individual yard activity</summary><div className="formgrid">
    <label>Student<select aria-label="Student" value={student} onChange={e=>setStudent(e.target.value)}><option value="">Choose student</option>{shownIds.filter((sid:string)=>!rosterOnly.includes(sid)&&!turns.some(x=>x.studentId===sid&&['Queued','In progress'].includes(x.status))).map((sid:string)=><option key={sid} value={sid}>{names(sid)}</option>)}</select></label>
    <label>Maneuver / activity<select aria-label="Maneuver / activity" value={activity} onChange={e=>setActivity(e.target.value)}><option value="">Choose maneuver</option>{yardActivities.map(a=><option key={a}>{a}</option>)}</select></label>
    {activity!=='Pre-trip inspection'&&<label>Participation<select value={participation} onChange={e=>setParticipation(e.target.value)}><option>Driving</option><option>Observing</option></select></label>}
   </div><label>Coaching notes<textarea rows={2} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)}/></label><button className="primary" disabled={busy||!student||!activity||live.some(x=>activity==='Pre-trip inspection'?x.mode==='Driving':participation==='Driving'&&x.mode!=='Observing')} onClick={()=>void startStudent()}>Start student turn</button></details>
  </div>}
  {!editing&&canEdit&&active&&!expired&&shownPhase==='Road'&&<details className="truck-edit" open={!!focusTruck&&!prior?.roadDriverId||undefined}><summary>Set current road driver &amp; notes</summary><label>Current road driver<select aria-label="Current road driver" value={driver} onChange={e=>setDriver(e.target.value)}><option value="">No current driver / choose student</option>{shownIds.filter((sid:string)=>!rosterOnly.includes(sid)).map((sid:string)=><option key={sid} value={sid}>{names(sid)}</option>)}</select></label><label>Route / coaching notes<textarea rows={2} value={roadNotes} maxLength={1000} onChange={e=>setRoadNotes(e.target.value)}/></label><button disabled={busy||(!driver&&!prior?.roadDriverId)} onClick={()=>void saveRoadActivity()}>Save current road activity</button><p className="muted">While parked. Record the completed road interval before changing drivers or moving passengers. Other assigned students are passengers; credit observation only when recording the actual interval.</p></details>}
  {editing&&<div className="truck-edit"><h4>{active?'Edit student roster':'Truck assignment'}</h4>
   <div className="formgrid">
    <label>Training type<select aria-label={truck.name+' training type'} value={phase} disabled={!canEdit||active||expired||busy} onChange={e=>setPhase(e.target.value)}><option>Yard</option><option>Road</option></select></label>
    <label>Assigned instructor<select aria-label={truck.name+' instructor'} value={employee} disabled={!canEdit||active||expired||busy} onChange={e=>setEmployee(e.target.value)}><option value="">Choose instructor</option>{teachers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   </div>
   <h4>Assigned students ({ids.length})</h4>{active&&<p className="muted">Select students from another truck to move them here. Finish their current turn first. The other truck keeps running if students remain.</p>}
   {ids.map(sid=>{const student=studentList.find(s=>s.id===sid);const caution=student?issue(student):'Student no longer at this campus';return <div className="field-crew-person" key={sid}><div><strong>{names(sid)}</strong>{caution&&<div className="muted">Roster only · {caution}</div>}</div><button type="button" disabled={!canEdit||expired||busy} onClick={()=>toggle(sid)}>Remove</button></div>;})}
   {!!groupIds.length&&<button type="button" disabled={busy} onClick={()=>setIds(old=>Array.from(new Set([...old,...groupIds])))}>Select confirmed group arrivals ({groupIds.length})</button>}
   {!!blocks.length&&<button type="button" disabled={busy} onClick={()=>setIds(old=>Array.from(new Set([...old,...blocks.map(b=>b.studentId)].filter(sid=>studentList.some(s=>s.id===sid)&&!other(sid)))))}>Select all confirmed students for this truck ({new Set(blocks.map(b=>b.studentId)).size})</button>}
   <label>Add students<input aria-label={'Search '+truck.name+' students'} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or student number"/></label>
   <div className="field-crew-picker">{studentList.filter(s=>[s.name,s.studentNumber,s.studentId,s.id].some(x=>String(x||'').toLowerCase().includes(search.trim().toLowerCase()))).map(s=><label key={s.id} className="field-crew-person"><input type="checkbox" checked={ids.includes(s.id)} disabled={busy||!ids.includes(s.id)&&!canTransfer(s.id)} onChange={()=>toggle(s.id)}/><span>{s.name} · {s.status}{other(s.id)?<small>{canTransfer(s.id)?'Move from ':'Assigned to (finish active turn) '}{names(other(s.id)!.unitId)}{canTransfer(s.id)?' on save':''}</small>:issue(s)?<small>Roster only · {issue(s)}</small>:null}</span></label>)}</div>
   <div className="reportactions">
    <button disabled={busy||!employee||!dirty||active&&!ids.length||!active&&ids.some(sid=>other(sid))} onClick={()=>void save(active?'Active':'Planned')}>Save roster</button>
    {!active&&!expired&&<button className="primary" disabled={busy||!ids.length||!employee} onClick={()=>void save('Active')}>Start truck</button>}
    <button type="button" disabled={busy} onClick={reset}>Cancel</button>
   </div>
  </div>}
  {message&&<p role="status">{message}</p>}
 </article>;
}
