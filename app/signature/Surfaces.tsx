import DailyStudentEvidence from '../daily-student-evidence';
import {recommendations} from '../../lib/one-insights';
import ManagementOverride,{ManagementPicker} from '../ManagementOverride';
import {alternativeTimes} from '../../lib/capacity-window';
import {PAYMENT_ROLES} from '../../lib/student-payments';
import {myDay,journey} from '../../lib/nexus';
import StudentGroupSchedule from '../student-group-schedule';
import {studentGroupWindows,validCalendarDay} from '../../lib/group-plan';
import {rotationCalendarEntries} from '../../lib/school-calendar';
import GroupPlan from '../group-plan';
import {useState,useEffect} from 'react';
import {ArrowRight,ArrowUpRight,ChevronRight,Clock3,GripVertical,Plus,Truck} from 'lucide-react';
import {sourceAttendanceSummary} from '../../lib/polischool-audit';
import CategoryPlan from '../category-plan';
import {activeSessions,recordedTrainingHours,instructionHours,type RecordData as R} from '../../lib/training';
import {studentDisplayStatus} from '../../lib/ceremony-recognition';
import {returningStudent} from '../../lib/returning-training';
import {graduationReadiness} from '../../lib/enterprise';
import {deriveAttentionAlerts} from '../../lib/attention-alerts';
import {unresolvedVehicleDefects} from '../../lib/training-dispatch';
import haul from './haul.jpg';
type Context={records:R[];campus?:R;date:string;time:string;now:Date;guide:boolean;employeeId:string;role:string;
 can:(id:string)=>boolean;route:(id:string,key?:string,campus?:string,day?:string)=>void;open:(id:string)=>void;busy:boolean;save:(r:R[])=>Promise<boolean>};
const label=(rows:R[],id:string)=>rows.find(x=>x.id===id)?.name||'Unassigned';
const amount=(n:number)=>Number(n.toFixed(2));
const field=(s:R)=>activeSessions(s).filter((x:any)=>['Present','Late','Left early'].includes(x.attendance));
function totals(s:R){
 const rows=field(s);
 const sum=(f:(r:any)=>boolean)=>amount(rows.filter(f).reduce((n:number,x:any)=>n+Number(x.hours||0),0));
 return {driving:sum(x=>x.mode==='Student driving'&&x.studentOperatedVehicle===true),observation:sum(x=>x.mode==='Observation')};
}
function blockRows(p:Context,day:string){
 return p.records.filter(x=>x.kind==='training-assignments'&&x.date===day&&x.status!=='Cancelled'&&
  !p.records.some(s=>s.id===x.studentId&&s.status==='Withdrawn')&&(p.role!=='Instructor'||x.status!=='Planned')).sort((a,b)=>a.start.localeCompare(b.start));
}
function band(p:Context,title:string,kicker:string,subtitle:string){
 return <div className="sg-band"><img src={haul} alt=""/><div><span className="sg-label">{kicker}</span><h1>{title}</h1><p>{subtitle}</p></div></div>
}
function Timer({start}:{start?:string}){
 const [stamp,setStamp]=useState(Date.now);
 useEffect(()=>{if(!start)return;const timer=setInterval(()=>setStamp(Date.now()),1000);return ()=>clearInterval(timer)},[start]);
 const elapsed=start?Math.max(0,Math.floor((stamp-Date.parse(start))/1000)):0;
 return <strong aria-label="Elapsed turn time">{String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</strong>;
}
export function Day(p:Context&{teaching:boolean}){
 const {records:r,date,time,route,teaching}=p;
 const queue=myDay(r,p.campus?.id||'',p.employeeId,p.role,date);
 const [focus,setFocus]=useState(''),[expanded,expand]=useState(''),[notice,say]=useState('');
 const learners=r.filter(x=>x.kind==='students'&&x.status!=='Withdrawn'&&!returningStudent(x,r,date));
 const fleet=r.filter(x=>x.kind==='fleet');
 const ready=(x:R)=>x.status==='Ready'&&!unresolvedVehicleDefects(r,x.id).length;
 const selfOnly=teaching&&p.role==='Instructor';
 const blocks=blockRows(p,date).filter(x=>!selfOnly||!!p.employeeId&&x.employeeId===p.employeeId&&x.status!=='Planned');
 const live=blocks.find(x=>x.status==='Confirmed'&&x.start<=time&&x.end>time);
 const next=blocks.find(x=>x.status==='Confirmed'&&x.start>time);
 const turns=r.filter(x=>x.kind==='yard-turns'&&x.date===date&&(!selfOnly||x.employeeId===p.employeeId));
 const groups:{title:string;items:R[];href:string}[]=[];
 if(!teaching&&p.campus)recommendations(r,p.role,p.campus.id,p.employeeId,date,(title,items,target)=>groups.push({title,items,href:'/?campus='+encodeURIComponent(p.campus!.id)+'&'+target}));
 const deferred=r.filter(x=>x.kind==='management-decisions'&&x.status==='Deferred'&&x.campusId===p.campus?.id);
 const flags=deriveAttentionAlerts(r,date).filter(x=>p.can(x.page));
 const track=learners.filter(s=>!focus||s.status===focus);
 const approvals=r.filter(x=>x.kind==='instructional-outbox'&&['Validated','Pending','Failed'].includes(x.status));
 const appointments=r.filter(x=>['test-bookings','appointments'].includes(x.kind)&&x.date>=date&&x.status!=='Cancelled').sort((a,b)=>a.date.localeCompare(b.date));
 const title=p.campus?.name.replace(/(,? NC| campus)$/i,'')||'Campus';
 const fieldCount=learners.filter(s=>['Yard','Road'].includes(s.status)).length;
 const shift=live||next;
 const current=turns.find(x=>x.status==='In progress')||turns.find(x=>x.status==='Queued');
 const running=current?.status==='In progress';

 async function turn(){
  if(!current||!window.confirm(running?'End this individual turn and save server time?':'Start timing this individual turn?'))return;
  const ok=await p.save([{...current,status:running?'Completed':'In progress',...(running?{notes:current.notes||''}:{})}]);
  say(ok?'Turn saved with server time.':'Turn not saved. Check the warning and refresh.');
 }
 const todayCrews=r.filter(x=>x.kind==='field-crews'&&x.campusId===p.campus?.id&&x.date===date&&x.status!=='Ended'&&(!selfOnly||x.employeeId===p.employeeId));
 const activeCrews=todayCrews.filter(x=>x.status==='Active');
 const fieldPanel=<section className="sg-workpanel" aria-label="Trucks and training activity"><div className="sg-workpanel-head"><h2>{selfOnly?'My trucks today':'Trucks & training today'}</h2><button className="sg-link" onClick={()=>route('yard-rotation')}>Truck command board <ArrowRight size={16}/></button></div>
 {!todayCrews.length?<p>No trucks assigned today. Open the Truck Command Board to assign an available truck.</p>:<div className="sg-crew-summary">{todayCrews.map(c=><button key={c.id} className="sg-crew-link" onClick={()=>route('yard-rotation',c.unitId)}><div><b>{label(r,c.unitId)}</b><span className="badge">{c.phase} · {c.status}</span></div><small>{label(r,c.employeeId)} · {c.studentIds?.length||0} students</small><span>{c.studentIds?.map((sid:string)=>label(r,sid)).join(', ')||'No students assigned'}</span>{c.roadDriverId&&<small>Driving: {label(r,c.roadDriverId)}</small>}{turns.filter(t=>t.unitId===c.unitId&&t.status==='In progress').map(t=><small key={t.id}>{label(r,t.studentId)} · {t.activity} · <Timer start={t.startedAt}/></small>)}<span className="sg-crew-cta">Manage {c.phase==='Road'?'road training':'yard turns'} <ArrowRight size={15}/></span></button>)}</div>}</section>;
 const dutyCount=r.filter(x=>x.kind==='student-duty-days'&&x.date===date&&x.campusId===p.campus?.id&&x.status==='Present').length;
 const dated=r.filter(x=>x.kind==='students'&&activeSessions(x).some(t=>t.date===date&&['Present','Late','Left early'].includes(t.attendance))).length;
 const workflow=<section className="sg-workpanel" aria-label="Daily workflows"><h2>Daily workflow</h2><div className="sg-workflow-grid">{[
  {target:'courses',title:'Attendance',detail:dutyCount+' checked in · '+dated+' with posted attendance',permission:'courses'},
  {target:'yard-rotation',title:'Yard & road',detail:activeCrews.length+' active '+(activeCrews.length===1?'truck':'trucks'),permission:'yard-rotation'},
  {target:'board',title:'Training schedule',detail:blocks.length+' scheduled lessons',permission:'dispatch'},
  {target:'closeout',title:'Daily training review',detail:'Logs, hours, grades and coaching notes',permission:'closeout'},
  ...(!teaching?[{target:'students',title:'Student records',detail:learners.length+' active students',permission:'students'},{target:'finance',title:'Tuition & balances',detail:'Student accounts and funding',permission:'finance'},{target:'leads',title:'Admissions',detail:'Inquiries and enrollment follow-up',permission:'leads'},{target:'staff',title:'Staff & payroll',detail:'Employee records and schedules',permission:'staff'}]:[])
 ].filter(a=>p.can(a.permission)).map(a=><button key={a.target} onClick={()=>route(a.target)}><span><b>{a.title}</b><small>{a.detail}</small></span><ArrowRight size={18}/></button>)}</div></section>;
 if(teaching){
  return <>{band(p,'My instruction',title,selfOnly?label(r,p.employeeId)+' · '+date:'Campus instruction · '+date)}
   {workflow}{fieldPanel}
   {p.campus&&<details className="sg-workpanel"><summary>Student training recorded today</summary><DailyStudentEvidence records={r} campus={p.campus.id} day={date} employee={selfOnly?p.employeeId||undefined:undefined} onStudent={p.open} compact/></details>}
   <details open={!!blocks.length}><summary>{selfOnly?'My scheduled lessons':'Campus scheduled lessons'} ({blocks.length})</summary>{blocks.map(b=><div className="sg-line" key={b.id}><button onClick={()=>p.open(b.studentId)}>{label(r,b.studentId)}</button><span>{b.start}–{b.end} · {b.phase} · {b.lessonObjective} · {label(r,b.unitId)}</span></div>)}</details>
   <details><summary>My tasks ({queue.length})</summary>{queue.map(x=><div className="sg-line" key={x.id}><button onClick={()=>route(x.page,x.key)}>{x.title}</button><span>{x.day||'Undated'} · {x.status}</span></div>)}</details></>;
 }
 return <>
 {band(p,title,'Campus command',fieldCount+' in field training · '+learners.filter(s=>s.status==='Classroom').length+' in classroom')}
 {workflow}{p.can('yard-rotation')&&fieldPanel}
 {!teaching&&p.campus&&<ManagementPicker records={r} role={p.role} save={p.save} busy={p.busy} campus={p.campus.id}/>}
 {!teaching&&deferred.length>0&&<details><summary>Deferred management work · {deferred.length}</summary>
 {deferred.map(d=>{const target=r.find(x=>x.id===d.target);return target?<div key={d.id}><p>{target.name} · {d.field} · {d.followUp}</p>
 <ManagementOverride record={target} initial={d.field} role={p.role} records={r} save={p.save} busy={p.busy}/></div>:null})}</details>}
 {!teaching&&groups.length>0&&<section aria-label="Campus priorities"><h2>Action needed today</h2>
 {groups.map(g=><details key={g.title}><summary>{g.title} · {g.items.length}</summary>
 {g.items.map(x=><p key={x.id}>{x.name} · {x.status} {x.due||x.dueDate||x.followUp||''} <a href={g.href+(x.kind==='enrollments'?'&application='+encodeURIComponent(x.id):'&record='+encodeURIComponent(x.id))}>Review record</a></p>)}</details>)}</section>}
 {p.employeeId&&<details open={!teaching&&queue.length>0}><summary>My Day · {queue.length} pending through today</summary>
 {queue.length===0&&<p>No assigned tasks, appointments or department items due.</p>}
 {queue.map(x=><div className="sg-line" key={x.id}><button className="sg-link" onClick={()=>route(x.page,x.key)}>{x.title}</button>
 <span>{[x.day&&x.day<date?'Carried forward':'',x.day||'Undated',x.priority,x.status].filter(Boolean).join(' · ')}</span></div>)}
 </details>}
 {p.guide&&<p className="sg-guidance">{teaching?'Select a student to review progress. Record each turn only when stationary.':'Review the training plan and fleet holds before publishing. Choose a phase below to see its roster.'}</p>}
 {teaching?<><div className="sg-current">
 <div><span className="sg-label">{live?'Current block':next?'Up next':'Schedule'}{shift?'   /   '+shift.start+' – '+shift.end:''}</span>
 {shift?<><h2><button onClick={()=>p.open(shift.studentId)}>{label(r,shift.studentId)} <ArrowUpRight/></button></h2>
 <p>{shift.phase} · {shift.unitId?label(r,shift.unitId):'Classroom'} · {shift.lessonObjective}</p></>:<p>No upcoming confirmed assignments. Check dispatch.</p>}</div>
 {current&&<div><span className="sg-label">{current.mode} · {label(r,current.studentId)}</span>
 <Timer start={running?current.startedAt:undefined}/>
 <button className="sg-primary" disabled={p.busy} onClick={turn}>{running?'End turn':'Start turn'} <Clock3 size={17}/></button></div>}</div>
 <div role="status">{notice}</div><small>Use only when stationary and safe. Never operate a device while driving.</small>
 <div className="sg-actions sg-quick">{[['courses','Attendance'],['yard-rotation','Yard turns'],['maneuver-grading','Record skills'],['closeout','Daily closeout']].map(([id,name])=>p.can(id)&&<button key={id} onClick={()=>route(id)}>{name} <ArrowUpRight size={16}/></button>)}</div></>:
 <div className="sg-figures">{[['Active students',learners.length,'students'],['Teaching blocks',blocks.length,'board'],['Trucks ready',fleet.filter(ready).length+' / '+fleet.length,'fleet'],['Open flags',flags.length,'attention']].map(([name,n,id])=><button key={name} onClick={()=>route(String(id))}><span>{name} <ArrowUpRight size={15}/></span><strong>{n}</strong></button>)}</div>}
 <div className="sg-columns"><div><div className="sg-row"><h2>{teaching?'My itinerary':'Training line-up'}</h2><button className="sg-link" onClick={()=>route('board')}>Rotation board <ArrowRight size={16}/></button></div>
 {blocks.length===0&&<p>No assignments in this view.</p>}
 {blocks.map(x=>{
 const current=x.status==='Confirmed'&&x.start<=time&&x.end>time;
 const s=r.find(student=>student.id===x.studentId);
 return <div key={x.id} className={'sg-stop'+(current?' current':'')}>
 <button aria-expanded={expanded===x.id} onClick={()=>expand(expanded===x.id?'':x.id)}>
 <time>{x.start}<small>{x.end}</small></time><span><b>{s?.name||'Check enrollment'}</b><small>{x.phase} · {teaching?x.lessonObjective:label(r,x.employeeId)}</small></span>
 <span>{current?'Now':x.status==='Planned'?'Draft':x.phase}<small>{x.unitId?label(r,x.unitId):'Classroom'}</small></span><ChevronRight size={18}/></button>
 {expanded===x.id&&<div className="sg-detail"><p>{x.status} · {x.lessonObjective}</p><button className="sg-link" onClick={()=>p.open(x.studentId)}>Open dossier <ArrowRight size={16}/></button></div>}</div>})}
 <div className="sg-row"><h2>{teaching?'Assigned students':'Student roster'}</h2>{!teaching&&<button className="sg-link" onClick={()=>route('students')}>Student records <ArrowRight size={16}/></button>}</div>
 {!teaching&&<div className="sg-chart">{['Classroom','Yard','Road'].map(phase=>{const n=learners.filter(x=>x.status===phase).length;return <button key={phase} aria-pressed={focus===phase} onClick={()=>setFocus(focus===phase?'':phase)}>{phase}<i><span style={{width:100*n/(learners.length||1)+'%'}}/></i>{n}</button>})}</div>}
 {r.filter(s=>s.kind==='students'&&(teaching?blocks.some(x=>x.studentId===s.id):track.includes(s))).map(s=><button key={s.id} className="sg-line" onClick={()=>p.open(s.id)}><b>{s.name}{sourceAttendanceSummary(s,r)&&<small>PoliSchool: {sourceAttendanceSummary(s,r)?.credited} credited h</small>}</b><span>{teaching?totals(s).driving+' h driving · '+totals(s).observation+' h observation':s.status}</span><ArrowUpRight size={16}/></button>)}
 </div><aside>
 <h2>{teaching?'Equipment':'Fleet status'}</h2>
 {fleet.filter(x=>!teaching||blocks.some(b=>b.unitId===x.id)).map(x=><div className="sg-line" key={x.id}><Truck size={19}/><b>{x.name}</b><span className={ready(x)?'ok':'hold'}>{ready(x)?'Ready':x.status==='Ready'?'Check defect':x.status}</span></div>)}
 {!teaching&&<><h2>Needs review</h2>{flags.slice(0,3).map(x=><button key={x.id} className="sg-line" onClick={()=>route(x.page,x.recordId)}><b>{x.recordName}<small>{x.title}</small></b><ChevronRight size={16}/></button>)}
 {!flags.length&&<p>No open flags in this view.</p>}
 {p.can('intelligence')&&<button className="sg-link" onClick={()=>route('intelligence')}>Research and saved briefings <ArrowRight size={16}/></button>}
 {p.can('closeout')&&<button className="sg-line" onClick={()=>route('closeout')}><b>Lesson reviews</b>{approvals.length} pending <ChevronRight size={15}/></button>}
 <h2>Upcoming appointments</h2>
 {appointments.slice(0,3).map(x=><button className="sg-line" key={x.id} onClick={()=>route(x.kind==='test-bookings'?'testing-scheduler':'calendar')}><b>{x.name}</b>{x.date}</button>)}
 {!appointments.length&&<p>No upcoming bookings.</p>}</>}
 <h2>Yard activity</h2>{!turns.length&&<p>No turns recorded today.</p>}
 {turns.map(x=><div className="sg-line" key={x.id}><b>{label(r,x.studentId)}<small>{x.mode}</small></b>{x.status==='Completed'?x.minutes+' min':x.status}</div>)}
 </aside></div></>
}
export function Board(p:Context&{initialDay?:string}){
 const [day,setDay]=useState(p.initialDay||p.date),[message,setMessage]=useState(''),[pending,setPending]=useState<{row:R;slot:string}|null>(null);
 useEffect(()=>{if(p.initialDay){setDay(p.initialDay);setPending(null)}},[p.initialDay]);
 const manager=['Owner','Campus manager'].includes(p.role);
 const slots=['07:00','09:00','12:00','14:00'];
 const rows=blockRows(p,day);
 const [year,month]=day.split('-').map(Number);
 const published=rotationCalendarEntries(p.records,year,month).filter(e=>e.date===day&&e.campusId===p.campus?.id);
 const rosterCount=new Set(published.flatMap(e=>e.studentIds||[])).size;
 const windows=published.filter(e=>e.category==='Supplemental training');
 const regular=published.filter(e=>e.category==='Full-day training');
 function move(id:string,slot:string){
  const row=rows.find(x=>x.id===id&&x.status==='Planned');
  if(!manager||!row||!slots.includes(slot)||row.start===slot)return;
  setPending({row,slot});
 }
 async function confirm(){
  if(!pending)return;
  const {row,slot}=pending;
  const ok=await p.save([{...row,start:slot,end:String(Number(slot.slice(0,2))+2).padStart(2,'0')+':00'}]);
  setMessage(ok?'Draft moved. No hours credited.':'Draft unchanged. Review the conflict above.');setPending(null);
 }
 return <><div className="sg-boardhead"><div><h1>Training schedule</h1></div>
 <label>Training date<input type="date" value={day} onChange={e=>{if(validCalendarDay(e.target.value)){setDay(e.target.value);setPending(null)}}}/></label>
 <button className="sg-primary" onClick={()=>p.route('dispatch',undefined,p.campus?.id,day)}>{manager?<><Plus size={17}/> Plan & publish</>:'Daily training plan'}</button></div>
 <div className="sg-row"><p>{rosterCount} published group students · {rows.length} individual lesson assignments</p>
 {p.can('calendar')&&<button className="sg-link" onClick={()=>p.route('calendar',undefined,p.campus?.id,day)}>View school calendar <ArrowRight size={16}/></button>}</div>
 <p>Published group rosters are synchronized with the school calendar. Group time is not attendance or driving credit. {manager?'Move an individual draft by dragging or selecting a two-hour slot.':'Individual lessons show confirmed assignments only.'}</p>
 <div className="sg-board">{[...slots,'Other'].map(slot=>{
 const list=rows.filter(x=>slot==='Other'?!slots.includes(x.start):x.start===slot);
 const groups=[...windows.filter(e=>slot==='Other'?!slots.includes(e.startTime||''):e.startTime===slot),
  ...regular.filter(e=>slot!=='Other'&&(e.startTime||'')<=slot&&slot<(e.endTime||''))];
 if(slot==='Other'&&!list.length&&!groups.length)return null;
 return <section key={slot} onDragOver={e=>{if(manager&&slot!=='Other')e.preventDefault()}} onDrop={e=>{e.preventDefault();move(e.dataTransfer.getData('text/plain'),slot)}}>
 <h2>{slot}<small>{new Set(groups.flatMap(e=>e.studentIds||[])).size} rostered · {list.length} lessons</small></h2>
 {groups.map(e=><article key={e.id} className="sg-published-group">
 <span className="sg-label">{e.category==='Full-day training'?'Regular full-day group':'Returning / supplemental group'}</span>
 <p><strong>{e.startTime}–{e.endTime}</strong> · {e.status}</p>
 {(e.studentIds||[]).map(id=><button key={id} onClick={()=>p.open(id)}><span>{label(p.records,id)}</span> <ArrowUpRight size={16}/></button>)}
 {!e.studentIds?.length&&<p>Reserve / check roster</p>}
 {e.coverageNote&&<p>{e.coverageNote}</p>}
 </article>)}
 {list.map(x=><article key={x.id} draggable={manager&&x.status==='Planned'} onDragStart={e=>e.dataTransfer.setData('text/plain',x.id)}>
 <span className="sg-label">{x.phase} / {x.status==='Planned'?'Draft':x.status}</span>
 <button onClick={()=>p.open(x.studentId)}>{label(p.records,x.studentId)} <ArrowUpRight size={16}/></button>
 <p>{x.start}–{x.end}<br/>{label(p.records,x.employeeId)}<br/>{x.unitId?label(p.records,x.unitId):'Classroom'}</p>
 {manager&&x.status==='Planned'&&<label><GripVertical size={16}/> Move draft<select aria-label={'Move '+label(p.records,x.studentId)} value={x.start} onChange={e=>move(x.id,e.target.value)}>{!slots.includes(x.start)&&<option>{x.start}</option>}{slots.map(t=><option key={t}>{t}</option>)}</select></label>}
 {manager&&x.status==='Planned'&&<RotationSuggestions rows={p.records} role={p.role} campus={p.campus?.id||''} today={p.date} time={p.time} id={x.id} move={move}/>}
 </article>)}{!list.length&&!groups.length&&<p>Open slot</p>}</section>})}</div>
 {pending&&<div className="sg-actions" role="group" aria-label="Confirm schedule change"><b>Move {label(p.records,pending.row.studentId)} to {pending.slot} for two hours?</b><button disabled={p.busy} className="sg-primary" onClick={confirm}>Save move</button><button onClick={()=>setPending(null)}>Cancel</button></div>}
 <p role="status">{message}</p>
 <GroupPlan day={day} campus={p.campus?.id||''} records={p.records}/>
 </>
}
export function Dossier(p:Context&{student:R}){
 const s=p.student,[tab,change]=useState('Training');
 const sum=totals(s),records=p.records,source=sourceAttendanceSummary(s,records);

 const gaps=graduationReadiness(s,records).gaps;

 const confirmed=field(s).filter((x:any)=>records.some(y=>y.kind==='instructional-outbox'&&y.studentId===s.id&&y.sessionId===x.id&&y.status==='Approved'&&x.hours===y.hours&&x.attendance===y.attendance));
 return <><div className="sg-identity"><span className="sg-label">{p.campus?.name} / {studentDisplayStatus(s,records)}</span><h1>{s.name}</h1><p>{s.program||'Training program'} · {s.cohort||'Cohort unassigned'}</p></div>
 <ManagementOverride key={s.id} record={s} records={records} role={p.role} busy={p.busy} save={p.save}/>
 <div className="sg-tabs">{['Training','Evidence','Journey'].map(x=><button key={x} aria-pressed={tab===x} onClick={()=>change(x)}>{x}</button>)}</div>
 {tab==='Training'?<>
 <StudentGroupSchedule windows={studentGroupWindows(s,records,p.date)}/>
 <h2>Recorded instruction</h2>{source&&<section aria-label="PoliSchool attendance reconciliation"><div className="sg-line"><b>PoliSchool credited attendance</b><strong>{source.credited} / {source.offered} h</strong></div><p>As of {source.asOf} · Academy OS dated training: {source.recordedThroughDate} h · {source.difference===0?'Totals match':source.difference+' h unreconciled difference'}.</p><small>Source attendance credits may include excused time. Verify the actual category and daily log before crediting instruction or road driving.</small></section>}{['Classroom','Yard','Road'].map(x=><div className="sg-line" key={x}><b>{x}</b>{amount(x==='Classroom'?instructionHours(s,x):recordedTrainingHours(s,x))} h</div>)}
 <p>{sum.driving} h individual driving · {sum.observation} h observation</p>
 <small>Yard and road recorded totals include observation. Classroom counts instruction only. Verify evidence before awarding credit.</small>
 {confirmed.length>0&&<p>Locally reviewed attendance · {amount(confirmed.reduce((n:number,x:any)=>n+Number(x.hours),0))} h</p>}
 <CategoryPlan student={s} records={records} campus={p.campus?.id||''}/>
 <h2>Attendance history</h2>{activeSessions(s).sort((a:any,b:any)=>b.date.localeCompare(a.date)).map((x:any,i:number)=><details key={x.id||i}><summary>{x.date} · {x.phase} · {x.hours} h</summary><p>{x.attendance} · {x.mode} · {x.instructor}</p><p>{x.notes}</p></details>)}
 {!activeSessions(s).length&&<p>No attendance recorded.</p>}</>:tab==='Evidence'?<>
 <h2>Skill progression</h2>{s.evaluations?.map((x:any)=><p key={x.id}>{x.skill} · {x.level} · {x.notes}</p>)}{!s.evaluations?.length&&<p>No skill entries.</p>}
 <h2>Readiness review</h2>{gaps.map(x=><p key={x}>{x}</p>)}
 <p>TPR · {records.find(x=>x.kind==='tpr'&&x.studentId===s.id)?.status||'Check evidence'}</p>
 {p.can('document-center')&&<button className="sg-link" onClick={()=>p.route('document-center')}>Open documents <ArrowUpRight/></button>}</>:<>
 <Timeline key={JSON.stringify([s.id,p.role,p.campus?.id])} {...p}/>
 <h2>Enrollment</h2><p>{s.startDate||'Start date pending'} · {studentDisplayStatus(s,records)}</p>{s.fundingStatus&&<p>Funding · {s.fundingStatus}</p>}
 <h2>Employment</h2><p>{s.career?.stage||'No placement recorded'}</p>
 {p.can('student-communications')&&<button className="sg-link" onClick={()=>p.route('student-communications')}>Communications <ArrowUpRight/></button>}</>}
 <div className="sg-actions"><button className="sg-primary" onClick={()=>p.route('students',s.id)}>Open Student 360 <ArrowRight size={17}/></button></div></>
}



function Timeline(p:Context&{student:R}){
 const campus=p.campus?.id||'',id=p.student.id;
 const billing=!!campus&&campus===p.student.campusId&&p.can('student-payments')&&PAYMENT_ROLES.includes(p.role as any);
 const [payments,setPayments]=useState<any[]>([]);
 const [state,setState]=useState(billing?'loading':'ready');
 const [attempt,retry]=useState(0);
 useEffect(()=>{
  if(!billing)return;
  const controller=new AbortController();
  setState('loading');
  fetch('/api/billing?studentId='+encodeURIComponent(id),{cache:'no-store',signal:controller.signal})
   .then(async response=>{
    if(!response.ok)throw Error();
    const data=await response.json();
    if(data.student?.id!==id||data.student.campus!==campus||!Array.isArray(data.payments))throw Error();
    if(!controller.signal.aborted){
     setPayments(data.payments.map(({created,status,verifiedAt,reversedAt}:any)=>({created,status,verifiedAt,reversedAt})));
     setState('ready');
    }
   }).catch(()=>{if(!controller.signal.aborted)setState('failed')});
  return ()=>controller.abort();
 },[id,campus,billing,attempt]);
 const history=journey(p.student,p.records,campus,p.role,payments);
 return <><h2>Student timeline</h2>
 {state==='loading'&&<p role="status">Loading payment history…</p>}
 {state==='failed'&&<p role="alert">Payment history unavailable. <button onClick={()=>retry(x=>x+1)}>Retry</button></p>}
 {state==='ready'&&!history.length&&<p>No dated events available for this profile.</p>}
 {history.map((event,i)=><div className="sg-line" key={i}><time>{event.day}</time><span>{event.label}</span></div>)}</>;
}

function RotationSuggestions(p:{rows:R[];role:string;campus:string;today:string;time:string;id:string;move:(id:string,start:string)=>void}){
 const [show,toggle]=useState(false);
 const times=show?alternativeTimes(p.rows,p.role,p.campus,p.id,p.today,p.time):[];
 return <details onToggle={e=>toggle(e.currentTarget.open)}><summary>Suggest alternative times</summary>
 <p>Same-day two-hour drafts only. Check shared staff, breaks and eligibility before confirming. Uses visible schedules and approved shifts.</p>
 {times.length?times.map(start=><button key={start} onClick={()=>p.move(p.id,start)}>Review {start}</button>):<p>No alternative meets the planning checks.</p>}
 </details>
}
