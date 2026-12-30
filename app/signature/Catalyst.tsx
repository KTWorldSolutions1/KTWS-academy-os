import {PartnerScores} from './AdmissionsQueue';
import OpportunityGrid from './OpportunityGrid';
import {useView} from './useView';
import {viewKey} from '../../lib/view-preference';
import {useState} from 'react';
import {channels,growthRoutes,origins,growthSummary,projection} from '../../lib/catalyst';
import {enterpriseManagers,enterpriseAdmissions} from '../../lib/academy-enterprise';
import {moduleAllowed} from '../../lib/roles';
import type {RecordData as R} from '../../lib/training';
import ResearchEvent from './ResearchEvent';

type Props={account:string;campus:R;records:R[];allRecords?:R[];topic?:string;onTopic?:(id:string)=>void;role:string;date:string;busy:boolean;route:(page:string,id?:string)=>void;save:(rows:R[])=>Promise<boolean>};
const destinations=[
 ['intelligence','Research and briefings'],['calendar','School calendar'],['funding','Funding agencies'],
 ['growth','Outreach & Partners'],['event-intake','Recruiting events'],['employment-offers','Employer offers'],
 ['marketing','Marketing Studio'],['finance','Tuition & Balances'],['intelligence','Review sources & briefings']
];
const department=(key:string)=>['research','marketing','enrollment','registrar','automation'].includes(key);
const money=(n:number)=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
export default function Catalyst(p:Props){
 const channel=channels[growthRoutes.indexOf(p.topic||'')]||'';
 const select=(c:string)=>p.onTopic?.(growthRoutes[channels.indexOf(c)]||'');
 const [edit,set]=useState<R|null>(null),[notice,say]=useState(''),[search,find]=useState(''),[school,scope]=useState(false);
 const manager=enterpriseManagers.includes(p.role),regional=['Owner','Regional admin'].includes(p.role);
 const campus=p.campus.id,rows=p.records,all=p.allRecords||rows;
 const opportunities=rows.filter(r=>r.kind==='enterprise-work'&&r.section==='catalyst'&&r.campusId===campus);
 const view=useView(viewKey(p.account,p.role,campus,'catalyst',p.topic||''),{columns:['Planning','Compact','Research'],stage:['All','Open','In review','Complete','Cancelled'],order:['Default','Due first','Title']});
 const channelOpportunities=opportunities.filter(x=>!channel||x.workType===channel);
 const shown=channelOpportunities.filter(x=>(view.options.stage==='All'||x.status===view.options.stage)&&(x.name+' '+x.territory+' '+x.status).toLowerCase().includes(search.toLowerCase()));
 if(view.options.order==='Due first')shown.sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999')));
 if(view.options.order==='Title')shown.sort((a,b)=>a.name.localeCompare(b.name));
 const staff=rows.filter(r=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(campus)&&enterpriseAdmissions.includes(r.accessRole));
 const linked=rows.filter(r=>['students','leads','partners','appointments'].includes(r.kind)||r.kind==='enterprise-work'&&['marketing','research','finance'].includes(r.section));
 const go=(id:string)=>department(id)?p.route('enterprise',id):p.route(id);
 const channelDescriptions=['Review verified local employer demand and labor market findings.','Plan community events and referral outreach.','Record grant and agency funding opportunities.','Identify and develop partner relationships.','Track recruitment activity by geographic area.','Identify employers and carrier relationships.','Review campaign attribution and plan new campaigns.','Build enrollment and tuition projections from explicit assumptions.','Review and record AI-assisted recommendations; verify before acting.'];
 const leads=rows.filter(x=>x.kind==='leads'),partners=rows.filter(x=>x.kind==='partners'),referrals=rows.filter(x=>x.kind==='referrals'),followups=leads.filter(x=>!['Enrolled','Closed','Cancelled','Lost'].includes(x.status)&&x.followUp&&x.followUp<=p.date);
 const [target,label]=destinations[channels.indexOf(channel)]||[];
 function start(type:string){
  say('');select(type);
  set({id:crypto.randomUUID(),campusId:campus,kind:'enterprise-work',section:'catalyst',workType:type,status:'Open',name:'',origin:type===channels[8]?origins[3]:type===channels[7]?origins[2]:origins[1],sourceDate:p.date,territory:p.campus.name,due:p.date,details:'',action:''});
 }
 async function save(r:R){
  say('');
  if(await p.save([r])){set(null);say('Opportunity saved.')}else say('Save failed. Check required fields and campus access.');
 }
 const field=(name:string,title:string,type='text')=><label>{title}<input required type={type} value={edit?.[name]??''} onChange={e=>set({...edit!,[name]:type==='number'?e.target.valueAsNumber:e.target.value})}/></label>;
 const reporting=regional&&school?all.filter(r=>r.kind==='campuses'&&r.status==='Active'):[p.campus];
 return <div className="catalyst">
 <nav aria-label="Growth Intelligence tools" className="ent-tools">{['',...channels].map(c=><button key={c} aria-pressed={channel===c} onClick={()=>{select(c);set(null);say('');find('')}}>{c||'Overview'}</button>)}</nav>
 {!channel&&<section className="ent-panel"><div className="ent-row"><h2>Growth pipeline</h2>{regional&&<label><input type="checkbox" checked={school} onChange={e=>scope(e.target.checked)}/> Compare active campuses</label>}</div>
 {reporting.map(c=>{
  const s=growthSummary(all,c.id,p.date);
  return <div key={c.id} className="ent-row"><strong>{c.name}</strong><span>{s.leads} inquiries · {s.converted} linked enrollments · {s.open} open opportunities · {s.due} due · {s.reviewed} reviewed</span></div>
 })}
 <p>Enrollment counts require a linked student beyond the draft stage. Work below applies to {p.campus.name}.</p>
 <div className="ent-tools"><button onClick={()=>go('enrollment')}>Admissions & Enrollment</button><button onClick={()=>go('registrar')}>Student records</button><button onClick={()=>go('calendar')}>Campus calendar</button>{manager&&<button onClick={()=>go('automation')}>Executive reporting</button>}</div></section>}
 {!channel&&<section className="ent-panel"><h2>Campus growth activity</h2><div className="ent-grid ent-metrics">{[['Inquiries',leads.length],['Inquiry follow-ups due',followups.length],['Partners',partners.length],['Recorded referrals',referrals.length]].map(([label,count])=><div key={label}><small>{label}</small><strong>{count}</strong></div>)}</div><div className="ent-tools">{moduleAllowed(p.role,'leads')&&<button onClick={()=>go('leads')}>Manage actual inquiries and follow-ups</button>}{moduleAllowed(p.role,'growth')&&<button onClick={()=>go('growth')}>Manage partners and referrals</button>}{moduleAllowed(p.role,'intelligence')&&<button onClick={()=>go('intelligence')}>Open research and briefings</button>}</div><h3>Plan your next growth activity</h3><div className="ent-action-grid">{channels.map((c,i)=><button key={c} onClick={()=>select(c)}><span><b>{c}</b><small>{channelDescriptions[i]}</small></span></button>)}</div></section>}
 {channel&&<section className="ent-panel"><div className="ent-row"><div><h2>{channel}</h2><p>{channelDescriptions[channels.indexOf(channel)]}</p></div><button className="ent-primary" onClick={()=>start(channel)}>New opportunity</button>
 {(department(target)||moduleAllowed(p.role,target))&&<button onClick={()=>go(target)}>{label}</button>}</div>
 {channel===channels[3]&&<PartnerScores {...p}/>}
 {channel===channels[4]&&<Territories rows={opportunities} filter={find}/>}
 {channel===channels[6]&&rows.filter(x=>x.kind==='enterprise-work'&&x.workType==='Campaign').map(c=>{
  const cohort=rows.filter(x=>x.kind==='leads'&&x.source===c.name);
  return <p key={c.id}>{c.name} · {cohort.length} attributed inquiries · {cohort.filter(x=>x.status==='Enrolled').length} marked enrolled</p>
 })}
 {channel===channels[7]&&<p>Scenarios use entered probabilities and net tuition. Actual receipts remain in Finance.</p>}
 {channel===channels[8]&&<OpportunityAI campus={campus} record={()=>start(channels[8])}/>}
 </section>}
 {edit&&<form className="ent-panel" onSubmit={e=>{e.preventDefault();void save(edit)}}>
 <div className="ent-row"><h3>{edit.workType}</h3><button type="button" onClick={()=>set(null)}>Close editor</button></div>
 <div className="ent-fields">{field('name','Opportunity title')}{field('territory','Territory or service area')}
 <label>Information type<select disabled={!!edit.revision||[channels[7],channels[8]].includes(edit.workType)} value={edit.origin} onChange={e=>set({...edit,origin:e.target.value})}>{origins.map(o=><option key={o}>{o}</option>)}</select></label>
 {edit.origin===origins[1]&&<>{field('sourceUrl','Original source URL','url')}{field('sourceDate','Discovery date','date')}<label>Published if known<input type="date" value={edit.publishedDate||''} onChange={e=>set({...edit,publishedDate:e.target.value})}/></label></>}
 <label>Supporting campus record<select required={edit.origin===origins[0]} value={edit.linkedId||''} onChange={e=>set({...edit,linkedId:e.target.value})}><option value="">None</option>{linked.map(x=><option key={x.id} value={x.id}>{x.name} · {x.kind}</option>)}</select></label>
 {edit.workType===channels[7]&&<>{field('seats','Prospects','number')}{field('probability','Expected conversion %','number')}{field('amount','Net tuition per student ($)','number')}</>}
 <label>Responsible employee<select value={edit.assignedTo||''} onChange={e=>set({...edit,assignedTo:e.target.value})}><option value="">Unassigned</option>{staff.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 {field('due','Follow-up date','date')}
 <label>Stage<select value={edit.status} onChange={e=>set({...edit,status:e.target.value})}><option>Open</option><option>In review</option></select></label></div>
 <label>Evidence and relevance<textarea required maxLength={4000} value={edit.details} onChange={e=>set({...edit,details:e.target.value})}/></label>
 <label>Recommended action<textarea required maxLength={800} value={edit.action} onChange={e=>set({...edit,action:e.target.value})}/></label>
 <button className="ent-primary" disabled={p.busy}>Save opportunity</button></form>}
 <p role="status">{notice}</p>
 {channelOpportunities.length>0?<section className="ent-panel"><h3>Recorded opportunities</h3><label>Find opportunities<input value={search} onChange={e=>find(e.target.value)} placeholder="Title, territory or stage"/></label>
 <div className="ent-fields">
 <label>Filter by stage<select value={view.options.stage} onChange={e=>view.change('stage',e.target.value)}>{['All','Open','In review','Complete','Cancelled'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Visible columns<select value={view.options.columns} onChange={e=>view.change('columns',e.target.value)}><option>Planning</option><option>Compact</option><option>Research</option></select></label>
 <label>Sort opportunities<select value={view.options.order} onChange={e=>view.change('order',e.target.value)}>{['Default','Due first','Title'].map(v=><option key={v}>{v}</option>)}</select></label>
 </div>
 <button onClick={()=>view.save()}>Save filters and order</button> <button onClick={()=>{find('');view.save(true)}}>Reset view</button>
 <p role="status">{view.message} Showing {shown.length} matching opportunities. Search text stays temporary.</p>
 {!shown.length&&<p>No recorded opportunities match these filters. Reset view to see all records.</p>}
 {shown.length>0&&<OpportunityGrid key={JSON.stringify([search,view.options.stage])} rows={shown} campus={campus} related={rows} columns={view.options.columns}>{r=><article key={r.id}>
 <h3>{r.name}</h3><small>{r.workType} · {r.territory} · {r.origin} · {r.status==='Complete'?(r.origin===origins[1]?'Source verified':'Reviewed'):r.status} · {r.createdAt}</small>
 {r.origin===origins[1]&&r.sourceUrl&&<p><a href={r.sourceUrl} rel="noopener noreferrer" target="_blank">Original source</a> · Discovered {r.sourceDate} {r.publishedDate&&' · Published '+r.publishedDate}</p>}
 <p>{r.details}</p><p>{r.action} · {staff.find(s=>s.id===r.assignedTo)?.name||'Unassigned'} · Due {r.due}</p>
 {r.workType===channels[7]&&<p>Estimate · {r.seats} prospects × {r.probability}% × {money(r.amount)} = {money(projection(r).revenue)} projected tuition</p>}
 {!['Complete','Cancelled'].includes(r.status)&&<button onClick={()=>{set(r);window.scrollTo(0,0)}}>Edit opportunity</button>}
 {manager&&r.status==='In review'&&<><button disabled={p.busy} onClick={()=>save({...r,status:'Complete'})}>{r.origin===origins[1]?'I verified the source':'Approve for follow-up'}</button><button disabled={p.busy} onClick={()=>save({...r,status:'Cancelled'})}>Decline</button></>}
 {r.status!=='Cancelled'&&<Convert {...p} item={r} staff={staff}/>}
 {manager&&r.workType===channels[1]&&r.origin===origins[1]&&r.status==='Complete'&&<ResearchEvent item={r} day={p.date} calendar={()=>go('calendar')}/>}
 </article>}</OpportunityGrid>}</section>:channel?<section className="ent-panel"><h3>No recorded {channel.toLowerCase()} opportunities yet</h3><p>Use New opportunity to record an actual finding, its source and follow-up action. This is separate from the live campus activity above.</p></section>:null}</div>;
}

function Territories({rows,filter}:{rows:R[];filter:(s:string)=>void}){
 const active=rows.filter(x=>x.status!=='Cancelled');
 return <div className="ent-tools">{Array.from(new Set(active.map(x=>x.territory))).map(t=>{
  const area=active.filter(x=>x.territory===t);
  return <button key={t} onClick={()=>filter(t)}>{t} · {area.length} opportunities · {area.filter(x=>x.status==='Complete').length} reviewed</button>
 })}</div>
}

function Convert(p:Props&{item:R;staff:R[]}){
 const [message,say]=useState(''),r=p.item;
 const related=p.records.filter(x=>x.campusId===r.campusId&&x.opportunityId===r.id);
 async function create(form:HTMLFormElement,kind:string){
  const fields=new FormData(form);
  const name=String(fields.get('name')||'').trim();
  const base={id:crypto.randomUUID(),campusId:r.campusId,kind,opportunityId:r.id,name};
  const row=kind==='tasks'?{...base,status:'Open',name:'Growth follow-up · '+r.name.slice(0,110),due:r.due,assignedTo:String(fields.get('employee')),priority:'Normal'}:
   kind==='partners'?{...base,status:'Active',relationshipStage:'Prospect',type:r.workType===channels[5]?'Employer':'Community referral',nextContact:r.due}:
   {...base,status:'New inquiry',email:String(fields.get('email')).trim(),source:r.name,contactConsent:fields.get('consent')==='yes',followUp:r.due};
  if(await p.save([row])){say('Campus record saved.');form.reset()}else say('Check existing records, permissions and required fields.');
 }
 return <details><summary>Assignments and referrals · {related.length}</summary>
 {related.map(x=><p key={x.id}><button onClick={()=>p.route(x.kind,x.id)}>{x.name} · {x.status}</button></p>)}
 {!related.some(x=>x.kind==='tasks')&&<form className="ent-fields" onSubmit={e=>{e.preventDefault();void create(e.currentTarget,'tasks')}}><label>Assign review<select required name="employee" defaultValue={r.assignedTo||''}><option value="">Choose</option>{p.staff.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><button disabled={p.busy}>Create task</button></form>}
 {r.status==='Complete'&&<>
 {moduleAllowed(p.role,'partners')&&!related.some(x=>x.kind==='partners')&&<form className="ent-fields" onSubmit={e=>{e.preventDefault();void create(e.currentTarget,'partners')}}><label>Partner organization<input name="name" maxLength={140} required/></label><button disabled={p.busy}>Create partner</button></form>}
 <form className="ent-fields" onSubmit={e=>{e.preventDefault();void create(e.currentTarget,'leads')}}><label>Prospect name<input name="name" required maxLength={140}/></label><label>Referral email<input name="email" type="email" required/></label><label><input type="checkbox" name="consent" value="yes" required/>Permission to record this referral confirmed</label><button disabled={p.busy}>Refer to admissions</button></form></>}
 <p role="status">{message}</p></details>;
}
function OpportunityAI({campus,record}:{campus:string;record:()=>void}){
 const [result,set]=useState(''),[busy,lock]=useState(false);
 async function draft(form:HTMLFormElement){
  const fields=new FormData(form);lock(true);
  try{
   const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({campusId:campus,scenario:fields.get('scenario'),organization:'',context:fields.get('context'),outputType:'Action plan',confirmNoPrivateData:fields.get('confirm')==='yes'})});
   const data=await res.json();set(res.ok?'AI recommendation · unverified\n'+data.draft:data.error||'Provider unavailable.');
  }catch{set('AI connection unavailable.')}finally{lock(false)}
 }
 return <form onSubmit={e=>{e.preventDefault();void draft(e.currentTarget)}}>
 <label>Scenario<select name="scenario"><option>Carrier partnership</option><option>Community event</option><option>Marketing campaign</option><option>WIOA intake</option></select></label>
 <label>Public context only<textarea name="context" maxLength={1500} required/></label>
 <label><input required type="checkbox" name="confirm" value="yes"/>I authorize sending this context to OpenAI and confirm it contains no private information.</label>
 <button disabled={busy}>Request AI recommendation</button>
 <p role="status" style={{whiteSpace:'pre-wrap'}}>{result}</p><button type="button" onClick={record}>Record a reviewed recommendation</button></form>
}
