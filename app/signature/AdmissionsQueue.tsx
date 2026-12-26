import {useState} from 'react';
import type {RecordData as R} from '../../lib/training';
import {admissionsQueue,partnerResults} from '../../lib/admission-followup';
import {makeCase,operationsSignals} from '../../lib/operations';
import {appointmentConflict} from '../../lib/admissions';
import {enterpriseAdmissions} from '../../lib/academy-enterprise';
import {moduleAllowed} from '../../lib/roles';
import {useView} from './useView';
import {viewKey} from '../../lib/view-preference';

type Props={records:R[];campus:R;role:string;employeeId:string;date:string;account:string;busy:boolean;save:(rows:R[])=>Promise<boolean>;route:(page:string,id?:string)=>void};
const filters=['All active','My assignments','Due','Missed visit','Visits today'];
export function AdmissionsQueue(p:Props&{resume:(r:R,application?:R)=>void}){
 const [query,find]=useState(''),[message,say]=useState(''),[selected,choose]=useState('');
 const view=useView(viewKey(p.account,p.role,p.campus.id,'enrollment','daily'),{filter:filters});
 if(!moduleAllowed(p.role,'leads')||!moduleAllowed(p.role,'calendar'))return null;
 const queue=admissionsQueue(p.records,p.campus.id,p.role,p.employeeId,p.date);
 const matches=queue.filter(x=>[true,x.mine,x.due,x.missed,x.today][filters.indexOf(view.options.filter)]&&x.lead.name.toLowerCase().includes(query.trim().toLowerCase()));
 const item=matches.find(x=>x.lead.id===selected)||matches[0];
 const staff=p.records.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(p.campus.id)&&enterpriseAdmissions.includes(x.accessRole));
 const signal=item&&operationsSignals([item.lead],p.date).find(x=>x.key===item.lead.id+':sales');
 async function assign(form:HTMLFormElement){
  const fields=new FormData(form),owner=staff.find(x=>x.id===fields.get('assignee'));
  if(!owner||!signal||item.tasks.length)return;
  const task={...makeCase(signal,p.records,p.date,crypto.randomUUID()),admissionReview:true,assignedTo:owner.id,owner:owner.name,plan:String(fields.get('plan')||'').trim()};
  say(await p.save([task])?'Assigned in Tasks. No message sent.':'Assignment failed. Reload to check for another open case.');
 }
 async function schedule(form:HTMLFormElement){
  const fields=new FormData(form),owner=staff.find(x=>x.id===fields.get('officer'));
  if(!owner||!item)return;
  const visit={id:crypto.randomUUID(),kind:'appointments',admissionVisit:true,name:item.lead.name+' — admissions visit',campusId:p.campus.id,personId:item.lead.id,assignedTo:owner.id,ownerId:owner.id,owner:owner.name,type:'Tour',status:'Scheduled',date:String(fields.get('day')),start:String(fields.get('start')),end:String(fields.get('end')),room:String(fields.get('room')||'').trim()};
  if(visit.date<p.date||visit.end<=visit.start||appointmentConflict(p.records,visit)){say('Choose a future opening without a room, employee or applicant conflict.');return}
  const ok=await p.save([visit]);
  say(ok?'Visit saved to the calendar. No invitation sent.':'Visit not saved. Check permissions and schedule conflicts.');
 }
 return <details className="ent-panel"><summary>Admissions follow-up · {queue.filter(x=>x.mine).length} assigned to me · {queue.filter(x=>x.missed).length} missed visits</summary>
 <div className="ent-fields"><label>Inquiry queue<select value={view.options.filter} onChange={e=>view.change('filter',e.target.value)}>{filters.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Find inquiry<input type="search" value={query} onChange={e=>find(e.target.value)}/></label></div>
 <button onClick={()=>view.save()}>Save queue filter</button> <span role="status">{view.message} {message}</span>
 {!item?<p>No matching active inquiries.</p>:<div className="ent-split"><div style={{maxHeight:360,overflow:'auto'}}>
 {matches.map(x=><button className="ent-listbutton" key={x.lead.id} aria-pressed={x===item} onClick={()=>{choose(x.lead.id);say('')}}>{x.lead.name} · {x.missed?'Missed visit':x.today?'Visiting today':x.due?'Due':x.lead.status}</button>)}</div>
 <section key={item.lead.id}><h3>{item.lead.name}</h3>
 <p>Follow-up {item.lead.followUp||'unscheduled'} · {item.tasks.length} open tasks</p>
 <button onClick={()=>p.route('leads',item.lead.id)}>Open inquiry</button>
 <button onClick={()=>p.resume(item.lead,item.application)}>{item.application?'Resume application':'Use in Enrollment 360'}</button>
 {moduleAllowed(p.role,'tasks')&&item.tasks.map(t=><button key={t.id} onClick={()=>p.route('tasks',t.id)}>{t.name} · {t.owner} · {t.due}</button>)}
 {moduleAllowed(p.role,'tasks')&&signal&&!item.tasks.length&&<form className="ent-fields" onSubmit={e=>{e.preventDefault();void assign(e.currentTarget)}}>
 <label>Follow-up employee<select name="assignee" required defaultValue=""><option value="">Choose staff</option>{staff.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label>Internal follow-up plan<input name="plan" required maxLength={1000}/></label>
 <button disabled={p.busy}>Assign review for today</button></form>}
 <details><summary>Visit and contact history</summary>
 {item.visits.map(r=><p key={r.id}>{r.date} · {r.start} · {r.owner} · {r.status}</p>)}
 {(Array.isArray(item.lead.notes)?item.lead.notes:[]).map((note:any,i:number)=><p key={i}>{note.at} · {note.channel} · {note.text}</p>)}
 {!item.visits.length&&!item.lead.notes?.length&&<p>No visits or contact notes recorded.</p>}</details>
 {item.next?<p>Next visit · {item.next.date} {item.next.start} · {item.next.owner}</p>:<form className="ent-fields" onSubmit={e=>{e.preventDefault();void schedule(e.currentTarget)}}>
 <label>Visit officer<select name="officer" required defaultValue={staff.some(s=>s.id===p.employeeId)?p.employeeId:''}><option value="">Select staff</option>{staff.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label>Visit day<input name="day" type="date" required min={p.date} defaultValue={p.date}/></label>
 <label>Visit start<input name="start" type="time" required/></label><label>Visit end<input name="end" type="time" required/></label>
 <label>Meeting room<input name="room" maxLength={100}/></label>
 <button disabled={p.busy}>Schedule admissions visit</button></form>}
 </section></div>}
 </details>
}

export function PartnerScores(p:Pick<Props,'records'|'campus'|'role'|'route'>){
 if(!moduleAllowed(p.role,'partners')||!moduleAllowed(p.role,'leads'))return null;
 const scores=partnerResults(p.records,p.campus.id,p.role);
 return <details className="ent-panel"><summary>Referral partner scorecards · {scores.length} organizations</summary>
 <p>Each inquiry counts once per linked partner. Organizations may share referrals. Conversion requires a linked student beyond the draft stage.</p>
 {scores.map(({partner,leads,referrals,applications,converted})=><details key={partner.id}><summary>{partner.name} · {converted} of {leads.length} inquiries converted</summary>
 <p>{referrals} referrals · {applications} inquiries with applications · {leads.length?Math.round(converted*100/leads.length)+'% conversion':'No conversion denominator'}</p>
 <button onClick={()=>p.route('partners',partner.id)}>Open organization</button>
 {leads.map(l=><button key={l.id} onClick={()=>p.route('leads',l.id)}>{l.name} · {l.status}</button>)}</details>)}
 </details>
}
