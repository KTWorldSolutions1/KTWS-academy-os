import {prepareDraft} from '../../lib/enrollment-draft';
import {enterpriseAdmissions} from '../../lib/academy-enterprise';
import {AdmissionsQueue} from './AdmissionsQueue';
import ProcessForm from './ProcessForm';
import {formIssue} from '../../lib/process-form';
import FrontDesk from './FrontDesk';
import Catalyst from './Catalyst';
import {Controls,ControlEditor} from './DepartmentControls';
import ResearchEvent from './ResearchEvent';
import {ResourceEditor} from './Resources';
import {inventoryTypes,stockReport} from '../../lib/resources';
import {useView} from './useView';
import {viewKey} from '../../lib/view-preference';
import CapacityWindow from './CapacityWindow';
import {assumptions,forecast} from '../../lib/forecast';
import {recoveryQueue} from '../../lib/nexus';
import {requestTypes,permittedWork} from '../../lib/academy-enterprise';
import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {ArrowRight,CheckCircle2,Plus,FileCheck2,ChevronLeft,ChevronRight} from 'lucide-react';
import type {RecordData as R} from '../../lib/training';
import {enterpriseSections,enterpriseManagers,workTypes,enrollmentSteps,enrollmentGate,enrollmentDocumentCategories,clearanceCategories,matchesIdentity,attachedVerified} from '../../lib/academy-enterprise';
import {classSeats,enrollmentChecks,salesStages} from '../../lib/admissions';
import {studentPlanningTargets} from '../../lib/campus-training-policy';
import {displayNameForPage,schoolSections} from '../../lib/simple-navigation';
import {moduleAllowed} from '../../lib/roles';
import {latestEvidence} from '../../lib/student-documents';
import './enterprise.css';
type P={account:string;records:R[];allRecords?:R[];topic?:string;onTopic?:(id:string)=>void;prospects?:boolean;campus:R;role:string;employeeId:string;date:string;busy:boolean;save:(rows:R[])=>Promise<boolean>;route:(target:string,id?:string)=>void;section:string;initialLead?:string;initialEnrollment?:string};
const uid=()=>crypto.randomUUID();
const money=(v:any)=>Number(v||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
const status=(r:R)=>!['Complete','Cancelled','Closed','Enrolled'].includes(r.status);
function Field({label,value,onChange,type='text'}:{label:string;value:any;onChange:(v:string)=>void;type?:string}){return <label>{label}<input type={type} value={value??''} onChange={e=>onChange(e.target.value)}/></label>}
function Check({label,checked,onChange}:{label:string;checked:boolean;onChange:(v:boolean)=>void}){return <label className="ent-check"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>}
import {pendingDeferrals} from '../../lib/application-hold';
function Enrollment(p:P){
 const [id,setId]=useState(p.initialEnrollment||''),[step,setStep]=useState(0),[e,setE]=useState<R|null>(null),[s,setS]=useState<R|null>(null),[query,setQuery]=useState(''),[leadId,setLeadId]=useState(p.initialLead||''),[existingId,setExistingId]=useState(''),[contact,setContact]=useState({name:'',email:'',phone:''}),[message,setMessage]=useState('');
 const cid=p.campus.id,manager=enterpriseManagers.includes(p.role),students=p.records.filter(r=>r.kind==='students'),leads=p.records.filter(r=>r.kind==='leads'),classes=p.records.filter(r=>r.kind==='classes'&&['Open for enrollment','In progress'].includes(r.status)),applications=p.records.filter(r=>r.kind==='enrollments');
 const deferrals=pendingDeferrals(applications,cid,p.role);
 const saved=applications.find(r=>r.id===id);
 const savedStudent=students.find(r=>r.id===saved?.studentId);
 useEffect(()=>{if(saved&&savedStudent){setE({...saved});setS({...savedStudent});}},[id,saved?.revision,savedStudent?.revision]);
 const lead=leads.find(r=>r.id===leadId);
 useEffect(()=>{if(p.initialLead){const l=leads.find(r=>r.id===p.initialLead);const a=applications.find(r=>r.workflowVersion==='360'&&r.leadId===p.initialLead);if(a){setId(a.id);setStep(Number(a.step||0));}else if(l){setContact({name:l.name,email:l.email||'',phone:l.phone||''});setExistingId(l.studentId||'');}}},[]);
 useEffect(()=>{const u=new URL(location.href);if(id)u.searchParams.set('application',id);else u.searchParams.delete('application');history.replaceState(null,'',u)},[id]);
 const matches=students.filter(r=>matchesIdentity({...contact,id:'candidate',kind:'students',status:''},r)||lead?.studentId===r.id||r.sourceLead===leadId&&!!leadId);
 const existing=students.find(r=>r.id===existingId);
 const changeE=(k:string,v:any)=>setE(a=>a?{...a,[k]:v}:a);
 const changeS=(k:string,v:any)=>setS(a=>a?{...a,[k]:v}:a);
 const launch=async()=>{
  setMessage('');
  const prior=applications.find(a=>a.status!=='Cancelled'&&(leadId&&a.leadId===leadId||existingId&&a.studentId===existingId));
  if(prior){if(prior.workflowVersion==='360'){setId(prior.id);setStep(0);return;}setMessage('A previous application exists. Review the linked student or original application instead of creating a duplicate.');return;}
  if(matches.length&&!existing){setMessage('Select the matching student profile or contact the registrar for review.');return;}
  if(existing&&(existing.status!=='Enrollment pending'||existing.classId||(existing.sessions||[]).length||existing.enrollmentId||existing.sourceLead&&existing.sourceLead!==leadId)){setMessage('This profile already has an enrollment or training history. Open Student 360 or request a registrar review.');return;}
  if(!existing&&!contact.name.trim()){setMessage('Enter the applicant name.');return;}
  if(lead?.studentId&&lead.studentId!==existingId){setMessage('Use the profile already linked to this inquiry.');return;}
  const eid=uid(),rows=prepareDraft(cid,contact,lead,existing,eid,uid());
  if(await p.save(rows)){setId(eid);setStep(1);setContact({name:'',email:'',phone:''});setLeadId('');setExistingId('');}
 };
 const verify=(c:string)=>attachedVerified(s||undefined,c)||s?.enrollmentDocumentStatus?.[c]==='Verified';
 const gates=e&&s?enrollmentGate(e,s,p.records,verify):[];
 const cls=classes.find(c=>c.id===e?.classId),available=cls?classSeats(p.records,cls):0;
 const latest=e?.holdHistory?.at(-1),held=latest?.action==='Defer';
 async function decide(form:HTMLFormElement){
  if(!manager||!e||!s)return;
  const fields=new FormData(form),action=held?'Resume':'Defer';
  if(!window.confirm(action+' this application and save the current draft? A new cohort and approval review will be required.'))return;
  const app={...e,holdRequest:{action,reason:fields.get('reason'),reviewOn:fields.get('reviewOn')},status:held?'Application review':'Waitlist',classId:'',approvalRequested:false,step:3};
  if(await p.save([{...s},app])){setStep(3);setMessage(held?'Application resumed. Review tuition and choose a cohort.':'Deferred. No class seat reserved.')}
 }
 async function persist(next=false,waitlist=e?.status==='Waitlist'){
  if(!s||!e)return;
  setMessage('');
  const app={...e,status:waitlist?'Waitlist':'Application review',step:Math.min(next?step+1:step,9),approvalRequested:step===9?e.approvalRequested:false};
  if(await p.save([{...s},app])){if(next)setStep(Math.min(step+1,9));setMessage('Draft saved.');}
 }
 async function approve(){
  if(!s||!e||!cls||!gates.every(Boolean)||!manager)return;
  if(!window.confirm('Approve this verified enrollment and assign one class seat? This does not record training, payment, or portal consent.'))return;
  const agency=p.records.find(r=>r.id===e.sponsorId);
  const app={...e,status:'Enrolled',checks:Object.fromEntries(enrollmentChecks.map(k=>[k,true])),deposit:0};
  const student={...s,...studentPlanningTargets(cls,p.records),status:'Enrolled',enrollment360Draft:false,classId:cls.id,program:cls.program,cohort:cls.name,startDate:cls.startDate,tuition:Number(e.tuition),fundingType:e.fundingType||'Cash',fundingAgency:agency?.name||'',sponsor:agency?.name||''};
  const linked=leads.find(l=>l.id===e.leadId);
  const rows:R[]=[student,app,...['Prepare orientation and class roster','Verify outstanding training clearance','Review student portal consent and invitation','Review tuition charge and receipt records'].map((name,i)=>({id:'e360:'+e.id+':'+i,kind:'tasks',name:name+' — '+s.name,status:'Open',campusId:cid,studentId:s.id,student:s.name,owner:i===0?'Lead instructor':'Admin assistant',due:cls.startDate,priority:'High'}))];if(linked)rows.push({...linked,status:'Enrolled',classId:cls.id,studentId:s.id});
  if(await p.save(rows))setMessage('Enrollment approved. Class seat and handoff tasks saved.');
 }
 const selectLead=(v:string)=>{setLeadId(v);const l=leads.find(r=>r.id===v);if(l){setContact({name:l.name,email:l.email||'',phone:l.phone||''});setExistingId(l.studentId||'');}};
 const selectClass=(v:string)=>{const c=classes.find(r=>r.id===v);setE(a=>a?{...a,classId:v,tuition:a.tuition===''?c?.tuition??'':a.tuition}:a);};
 const selected=!!e&&!!s;
 return <div className="ent-enrollment">
 {!!deferrals.length&&<details className="ent-panel"><summary>Deferred applications · {deferrals.filter(x=>x.day<=p.date).length} due · {deferrals.length} waiting</summary>
 {deferrals.map(x=><div className="ent-row" key={x.id}>
 <button onClick={()=>{setId(x.id);setStep(Number(x.step||0));setMessage('')}}>{x.name} · {x.day<=p.date?'Review due':'Upcoming'} · {x.day}</button>
 <a href={'/?view=calendar&campus='+encodeURIComponent(cid)+'&day='+x.day}>Calendar for {x.day}</a></div>)}</details>}
 <details><summary>Enrollment totals</summary> <div className="ent-grid ent-metrics"><div><small>Open applications</small><strong>{applications.filter(status).length}</strong></div><div><small>Waitlist</small><strong>{applications.filter(r=>r.status==='Waitlist').length}</strong></div><div><small>Confirmed enrollments</small><strong>{applications.filter(r=>r.status==='Enrolled').length}</strong></div><div><small>Open seats</small><strong>{classes.reduce((n,c)=>n+classSeats(p.records,c),0)}</strong></div></div>
</details>
 <AdmissionsQueue {...p} resume={(lead,application)=>{
  if(application?.workflowVersion==='360'){setId(application.id);setStep(Number(application.step||0));setMessage('');return}
  if(application){p.route(application.studentId?'students':'leads',application.studentId||lead.id);return}
  setId('');setE(null);setS(null);setStep(0);setMessage('');selectLead(lead.id);
 }}/>
 <div className="ent-split"><section className="ent-panel" aria-label="Applications"><div className="ent-row"><h3>Applications</h3><button onClick={()=>{setId('');setE(null);setS(null);setStep(0);setMessage('');requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ent-workflow select')?.focus())}}><Plus size={15}/> New</button></div><label>Search applications<input value={query} onChange={x=>setQuery(x.target.value)} placeholder="Name or status"/></label>{applications.filter(a=>(a.name+' '+a.status).toLowerCase().includes(query.toLowerCase())).map(a=><button className="ent-listbutton" key={a.id} aria-pressed={a.id===id} onClick={()=>{if(a.workflowVersion==='360'){setId(a.id);setStep(Number(a.step||0));setMessage('')}else if(a.studentId&&students.some(s=>s.id===a.studentId))p.route('students',a.studentId);else p.route('leads',a.leadId)}}><b>{a.name}</b><small>{a.status}</small></button>)}{!applications.length&&<p>No applications yet.</p>}</section>
 <section className="ent-panel ent-workflow">{!selected?<><h2>Start or link an application</h2><label>Existing inquiry<select value={leadId} onChange={x=>selectLead(x.target.value)}><option value="">Direct applicant</option>{leads.filter(l=>l.status!=='Closed').map(l=><option key={l.id} value={l.id}>{l.name} — {l.status}</option>)}</select></label><div className="ent-fields"><Field label="Full legal name" value={contact.name} onChange={v=>setContact({...contact,name:v})}/><Field label="Email" type="email" value={contact.email} onChange={v=>setContact({...contact,email:v})}/><Field label="Phone" value={contact.phone} onChange={v=>setContact({...contact,phone:v})}/></div><label>Link an existing student profile<select value={existingId} onChange={x=>setExistingId(x.target.value)}><option value="">Create new pending profile</option>{students.map(r=><option value={r.id} key={r.id}>{r.name} — {r.status}</option>)}</select></label>{matches.length>0&&<div className="ent-callout"><b>Possible existing profile</b>{matches.map(r=><div className="ent-row" key={r.id}>{r.name} · {r.status}<button onClick={()=>setExistingId(r.id)}>Link</button><button onClick={()=>p.route('students',r.id)}>Open</button></div>)}</div>}<button className="ent-primary" disabled={p.busy} onClick={launch}>Create / link application <ArrowRight size={16}/></button></>:<>
 <div className="ent-row"><div><h2>{s.name}</h2><p>{e.status} · {gates.filter(Boolean).length}/10 ready</p></div><button onClick={()=>p.route('students',s.id)}>Student 360</button></div>
 <div className="ent-progress"><div style={{width:gates.filter(Boolean).length*10+'%'}}/></div>
 {held&&<p role="status">Deferred · review {latest.reviewOn} · {latest.reason}</p>}
 {e.status!=='Enrolled'&&manager&&<details key={e.id+e.revision}><summary>{held?'Lift application hold':'Defer application'}</summary>
 <form className="ent-fields" onSubmit={event=>{event.preventDefault();void decide(event.currentTarget)}}>
 {!held&&<label>Review on<input type="date" name="reviewOn" required/></label>}
 <label>Decision reason<input name="reason" required maxLength={500}/></label>
 <button disabled={p.busy}>{held?'Confirm resumption':'Confirm deferral'}</button></form></details>}
 {!!e.holdHistory?.length&&<details><summary>Deferral history</summary>{e.holdHistory.map((h:R,i:number)=><p key={i}>{h.action} · {h.at} · {h.actor} · {h.reason} {h.reviewOn} {h.previousClassId&&' · Previous cohort '+(classes.find(c=>c.id===h.previousClassId)?.name||h.previousClassId)}</p>)}</details>}
 {e.applicationFields&&<fieldset disabled={e.status==='Enrolled'}><legend>Campus application fields</legend>
 <ProcessForm item={{...e.applicationFields,workType:'Process review',campusId:cid}} rows={[]} set={v=>changeE('applicationFields',{...e.applicationFields,answers:v.answers})}/>
 <small>Required responses must be entered before requesting approval.</small></fieldset>}
 {e.status==='Enrolled'?<div className="ent-callout"><CheckCircle2/> Approved application. Open the student profile, billing or portal tools to continue.</div>:<>
 <div className="ent-steps">{enrollmentSteps.map((name,i)=><button key={name} aria-current={step===i?'step':undefined} onClick={()=>setStep(i)}><span>{gates[i]?'✓':i+1}</span>{name}</button>)}</div>
 <h3>{step+1}. {enrollmentSteps[step]}</h3>
 {step===0&&<p>Linked to {s.name} · {s.id}. {e.leadId?'Inquiry linked.':'Direct application.'} Identity is fixed to prevent duplicate enrollments.</p>}
 {step===1&&<div className="ent-fields">{[['name','Full legal name'],['email','Email'],['phone','Phone'],['address','Mailing address']].map(([k,label])=><Field key={k} label={label} value={s[k]} onChange={v=>changeS(k,v)}/>)}<Field label="Emergency contact" value={e.emergencyName} onChange={v=>changeE('emergencyName',v)}/><Field label="Emergency phone" value={e.emergencyPhone} onChange={v=>changeE('emergencyPhone',v)}/></div>}
 {step===2&&<><Check label="Application and program eligibility reviewed against school requirements" checked={!!e.eligibilityReviewed} onChange={v=>changeE('eligibilityReviewed',v)}/><label>Eligibility review reference / notes<textarea value={e.eligibilityNote||''} onChange={x=>changeE('eligibilityNote',x.target.value)} placeholder="Describe review and reference evidence; no SSN or medical details."/></label></>}
 {(step===3||step===8)&&<><label>Approved class / program<select disabled={held} value={e.classId||''} onChange={x=>selectClass(x.target.value)}><option value="">Select a cohort</option>{classes.map(c=><option key={c.id} value={c.id}>{c.program} · {c.name} · {c.startDate} · {classSeats(p.records,c)} seats</option>)}</select></label>{cls&&<div className="ent-callout">{cls.program} · {cls.startDate} — {cls.endDate}<p>{available} seats available. A draft does not reserve a seat.</p><p>{Object.entries(studentPlanningTargets(cls,p.records)).map(([key,value])=>key.replace('target','')+': '+value+'h').join(' · ')}</p></div>}{step===8&&!held&&<button disabled={p.busy} onClick={()=>persist(false,e.status!=='Waitlist')}>{e.status==='Waitlist'?'Return to application review':'Save to waitlist'}</button>}</>}
 {step===4&&<><div className="ent-fields"><label>Funding method<select value={e.fundingMethod} onChange={x=>changeE('fundingMethod',x.target.value)}>{['Self-pay','Agency sponsorship','Employer sponsorship','Pending authorization'].map(t=><option key={t}>{t}</option>)}</select></label><label>Funding type<select value={e.fundingType||'Cash'} onChange={x=>changeE('fundingType',x.target.value)}>{['Cash','Payment plan','WIOA','WRLP','Vocational rehabilitation','Employer','Other'].map(t=><option key={t}>{t}</option>)}</select></label><Field label="Reviewed tuition quote ($)" type="number" value={e.tuition} onChange={v=>changeE('tuition',v)}/>{e.fundingMethod?.includes('sponsorship')&&<label>Authorized funding agency<select value={e.sponsorId||''} onChange={x=>changeE('sponsorId',x.target.value)}><option value="">Choose agency</option>{p.records.filter(r=>r.kind==='funding').map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}</div><Field label="Payment terms / funding authorization reference" value={e.fundingNote} onChange={v=>changeE('fundingNote',v)}/><Check label="Reviewed actual quote, terms and funding evidence" checked={!!e.fundingReviewed} onChange={v=>changeE('fundingReviewed',v)}/><button onClick={()=>p.route('sponsorships')}>Funding approvals</button> <button onClick={()=>p.route('student-payments')}>Payment center</button><p>Quotes are not posted payments. Finance reviews charges and receipts after approval.</p></>}
 {(step===5||step===7)&&<>{(step===5?enrollmentDocumentCategories:clearanceCategories).map(c=><div key={c} className="ent-row ent-evidence"><span>{c}</span><span className={verify(c)?'ent-ok':'ent-pending'}>{verify(c)?'Verified':latestEvidence(s,c)?.key?'Review pending':s.enrollmentDocumentStatus?.[c]||'Missing / restricted'}</span></div>)}{moduleAllowed(p.role,'document-center')&&<button onClick={()=>p.route('document-center',s.id)}><FileCheck2 size={16}/> Open secure document center</button>}{step===7&&<><Check label="Reviewed training restrictions and outstanding requirements" checked={!!e.clearanceReviewed} onChange={v=>changeE('clearanceReviewed',v)}/><label>Clearance disposition<textarea value={e.clearanceNote||''} onChange={x=>changeE('clearanceNote',x.target.value)} placeholder="List outstanding requirements or evidence references. Do not enter medical results."/></label><p>Enrollment does not release yard or road training. Existing instructor and permit gates remain in force.</p></>}</>}
 {step===6&&<><div className="ent-row ent-evidence">Signed enrollment agreement <b>{verify('Enrollment agreement')?'Verified':'Missing / awaiting verification'}</b></div><Check label="Applicant received the signed agreement, approved catalog, disclosures and school policies" checked={!!e.disclosuresDelivered} onChange={v=>changeE('disclosuresDelivered',v)}/><p>Upload the actual signed agreement; this checklist does not sign documents on the student's behalf.</p>{moduleAllowed(p.role,'document-center')&&<button onClick={()=>p.route('document-center',s.id)}>Secure agreement upload</button>}</>}
 {step===9&&!held&&<><div className="ent-review">{enrollmentSteps.slice(0,9).map((name,i)=><button key={name} onClick={()=>setStep(i)}><span>{name}</span><b>{gates[i]?'Ready':'Review needed'}</b></button>)}</div><Check label="Submit this application for management approval" checked={!!e.approvalRequested} onChange={v=>changeE('approvalRequested',v)}/>{manager&&<button className="ent-primary" disabled={p.busy||!gates.every(Boolean)} onClick={approve}>Approve and enroll</button>}<p>{manager?'Approval requires all ten steps and verified files.':'Management will review before enrollment.'}</p></>}
 <div className="ent-actions"><button disabled={step===0||p.busy} onClick={()=>setStep(step-1)}><ChevronLeft size={16}/> Back</button><button disabled={p.busy} onClick={()=>persist()}>Save draft</button>{step<9&&<button className="ent-primary" disabled={p.busy} onClick={()=>persist(true)}>Save & continue <ChevronRight size={16}/></button>}</div></>}
 </>}
 {message&&<p role="status" className="ent-callout">{message}</p>}</section></div></div>
}
function MarketingQR({item}:{item:R}){const [url,setUrl]=useState(''),[qr,setQr]=useState('');useEffect(()=>{if(!item.sourceUrl){setQr('');return;}try{const u=new URL(item.sourceUrl);if(u.protocol!=='https:')return;u.searchParams.set('utm_source','academy');u.searchParams.set('utm_medium','qr');u.searchParams.set('utm_campaign',item.id);setUrl(u.href);QRCode.toDataURL(u.href,{width:220,margin:2}).then(setQr).catch(()=>setQr(''));}catch{setQr('');}},[item.id,item.sourceUrl]);return qr?<div className="ent-callout"><b>Campaign QR</b><img src={qr} alt="QR code for campaign link" width={180} height={180}/><a href={qr} download={'campaign-'+item.id+'.png'}>Download QR</a><button onClick={()=>navigator.clipboard.writeText(url)}>Copy campaign link</button><small>Use the campaign title in lead source attribution. External analytics require a connected website.</small></div>:null}
import {Correspondence} from './Correspondence';
import {DeskChecks} from './DeskChecks';
function WorkDesk(p:P){
 const stockView=useView(viewKey(p.account,p.role,p.campus.id,p.section,'stock'),{category:['',...inventoryTypes],attention:['','low','out','order'],group:['Category','Vendor']});
 const report=p.section==='automation'?stockReport(p.records,p.campus.id,stockView.options.category,stockView.options.attention):[];
 const [selectedGroup,drill]=useState('');
 const groupName=(r:R)=>String((stockView.options.group==='Category'?r.category:r.vendor)||'Unspecified');
 const groups=new Map<string,number>();
 for(const {item} of report)groups.set(groupName(item),(groups.get(groupName(item))||0)+1);
 const activeGroup=groups.has(selectedGroup)?selectedGroup:'';
 const detailRows=report.filter(x=>!activeGroup||groupName(x.item)===activeGroup);
 const csv=[['SKU','Category','On hand','Checked out','Reorder point','Open order'],...detailRows.map(({item,available,out,pending})=>[item.sku,item.category,available,out,item.minimum,pending?'Yes':'No'])].map(row=>row.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const section=p.section,types=(workTypes[section]||[]).filter(t=>!['Desk checklist','Sponsor allocation'].includes(t)),items=p.records.filter(r=>r.kind==='enterprise-work'&&r.section===section&&!['Desk checklist','Sponsor allocation'].includes(r.workType)),[edit,setEdit]=useState<R|null>(null),[search,setSearch]=useState(''),[filter,setFilter]=useState('All'),[msg,setMsg]=useState('');
 const open=items.filter(status),leads=p.records.filter(r=>r.kind==='leads'),students=p.records.filter(r=>r.kind==='students'),partners=p.records.filter(r=>r.kind==='partners'),tasks=p.records.filter(r=>r.kind==='tasks'),manager=enterpriseManagers.includes(p.role);
 const metrics:Record<string,[string,any][]>={
 recruiting:[['Open inquiries',leads.filter(status).length],['Follow-ups due',leads.filter(l=>status(l)&&l.followUp&&l.followUp<=p.date).length],['Conversion',leads.length?Math.round(leads.filter(l=>l.status==='Enrolled').length/leads.length*100)+'%':'—']],
 research:[['Sources recorded',items.length],['Awaiting review',open.length],['Reviewed',items.filter(r=>r.status==='Complete').length]],
 outreach:[['Partners',partners.length],['Referrals',p.records.filter(r=>r.kind==='referrals').length],['Follow-ups',open.length]],
 marketing:[['Campaigns',items.filter(r=>r.workType==='Campaign').length],['Content drafts',items.filter(r=>r.workType==='Content draft').length],['Attributed inquiries',leads.filter(l=>items.some(r=>r.workType==='Campaign'&&l.source===r.name)).length]],
 registrar:[['Student profiles',students.length],['Pending profiles',students.filter(s=>s.status==='Enrollment pending').length],['Review queue',open.length]],
 finance:[['Student accounts',students.length],['Finance reviews',open.length],['Written sponsor records',p.records.filter(r=>r.kind==='sponsorships').length]],
 office:[['Visitors today',items.filter(i=>i.workType==='Visitor check-in'&&i.createdAt?.slice(0,10)===p.date).length],['Open desk requests',open.length],["Today's appointments",p.records.filter(r=>r.kind==='appointments'&&r.date===p.date).length]],
 hr:[['Active employees',p.records.filter(r=>r.kind==='staff'&&r.status==='Active').length],['Open HR reviews',open.length],['Credential records',p.records.filter(r=>r.kind==='staff-credentials').length]],
 automation:[['Active students',students.filter(s=>!['Graduated','Withdrawn','Enrollment pending'].includes(s.status)).length],['Open staff tasks',tasks.filter(status).length],['Proposals pending',open.length]]
 };
 const savedQueue=useView(viewKey(p.account,p.role,p.campus.id,section,'work-queue'),{owner:['Everyone','Assigned to me','Unassigned'],deadline:['Any deadline','Due today','Overdue'],type:['All types',...types]});
 const [marked,mark]=useState<string[]>([]),[delegate,assign]=useState('');
 const queue=items.filter(r=>{
  const {owner,deadline,type}=savedQueue.options;
  return (type==='All types'||r.workType===type)&&(owner==='Everyone'||(owner==='Unassigned'?!r.assignedTo:!!p.employeeId&&r.assignedTo===p.employeeId))&&
   (deadline==='Any deadline'||status(r)&&r.due&&(deadline==='Due today'?r.due===p.date:r.due<p.date))&&
   (filter==='All'||r.status===filter)&&[r.name,r.workType,r.category,p.records.find(x=>x.id===r.linkedId)?.name].join(' ').toLowerCase().includes(search.trim().toLowerCase());
 }).sort((a,b)=>String(a.due||'9999').localeCompare(b.due||'9999'));
 const selectedMail=queue.filter(r=>marked.includes(r.id)&&r.workType==='Correspondence'&&status(r));
 async function delegateMail(){
  if(!manager||!delegate||!selectedMail.length||selectedMail.length>60)return;
  if(!window.confirm('Reassign '+selectedMail.length+' visible correspondence items?'))return;
  const ok=await p.save(selectedMail.map(r=>({...r,assignedTo:delegate})));
  if(ok){mark([]);assign('');setMsg('Correspondence reassigned.')}else setMsg('Assignment failed. Reload the latest queue.');
 }
 const newItem=(type=section==='office'?'Office request':types[0])=>{setEdit({id:uid(),kind:'enterprise-work',name:'',status:'Open',campusId:p.campus.id,section,workType:type,due:p.date,details:''});setMsg('');};
 useEffect(()=>{if(edit)document.getElementById('enterprise-work-editor')?.scrollIntoView({behavior:'auto',block:'start'})},[edit?.id]);
 function handoff(){
  const timeZone=/dallas|mansfield/i.test(p.campus.name)?'America/Chicago':'America/New_York';
  const updated=items.filter(x=>Number.isFinite(Date.parse(x.updatedAt))&&new Date(x.updatedAt).toLocaleDateString('en-CA',{timeZone})===p.date);
  const overdue=open.filter(x=>x.due&&x.due<p.date);
  newItem('Shift handoff');
  setEdit(previous=>previous&&{...previous,name:'Shift handoff · '+p.date,details:updated.length+' items updated today. '+open.length+' open, including '+overdue.length+' overdue. Review the department queue for outstanding actions.'});
 }
 const projection=forecast(edit?.assumptions);
 const recovery=section==='recruiting'?recoveryQueue(p.records,p.campus.id,p.role,p.date):[];
 const change=(k:string,v:any)=>setEdit(a=>a?{...a,[k]:v}:a);
 const fieldIssue=edit?formIssue(edit,items.find(x=>x.id===edit.id),p.records):null;
 async function save(){if(!fieldIssue&&edit&&await p.save([edit])){setEdit(null);setMsg('Work item saved.');}}
 async function task(item:R){const id='ent-task:'+item.id;if(tasks.some(t=>t.id===id)){setMsg('Task already exists. Open Tasks & Appointments.');return;}const ok=await p.save([{id,kind:'tasks',name:'Review '+item.section+' work item — '+item.id.slice(0,8),status:'Open',campusId:p.campus.id,owner:'Campus manager',due:item.due||p.date,priority:'Normal'}]);if(ok)setMsg('Review task created.');}
 const duplicates=section==='registrar'||section==='recruiting'?[...students,...leads].filter((a,i,all)=>all.slice(i+1).some(b=>matchesIdentity(a,b)&&a.id!==b.studentId&&b.id!==a.studentId&&a.sourceLead!==b.id&&b.sourceLead!==a.id)):[];
 return <>{section==='marketing'&&<section className="ent-panel ent-marketing" aria-label="Marketing actions"><div><h2>Campaigns & content</h2><p>Plan outreach campaigns, draft content, create trackable QR links and review recorded inquiry sources.</p></div><div className="ent-action-grid">{[['Campaign','Create a campaign','Set a public destination and generate a campaign QR code.'],['Content draft','Plan content','Draft a message, flyer or campaign concept for review.'],['Reputation review','Review feedback','Record a follow-up or reputation review.']].map(([type,title,help])=><button key={type} onClick={()=>newItem(type)}><span><b>{title}</b><small>{help}</small></span><Plus size={18}/></button>)}</div><div className="ent-actions ent-context-actions">{moduleAllowed(p.role,'event-intake')&&<button onClick={()=>p.route('event-intake')}>Event signup & lead capture <ArrowRight size={14}/></button>}{moduleAllowed(p.role,'leads')&&<button onClick={()=>p.route('leads')}>Track inquiries <ArrowRight size={14}/></button>}{moduleAllowed(p.role,'growth')&&<button onClick={()=>p.route('growth')}>Outreach results <ArrowRight size={14}/></button>}</div></section>}<section className="ent-panel"><div className="ent-grid ent-metrics">{(metrics[section]||[]).map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div></section>
 {section==='registrar'&&<RegistrarDirectory {...p} students={students}/>}
 {section==='recruiting'&&<section className="ent-panel"><div className="ent-row"><h3>Live recruiting pipeline</h3><button onClick={()=>p.route('leads')}>Manage inquiries <ArrowRight size={16}/></button></div><div className="ent-pipeline">{salesStages.map(stage=><div key={stage}><small>{stage}</small><strong>{leads.filter(r=>r.status===stage).length}</strong>{leads.filter(r=>r.status===stage).slice(0,4).map(l=><button key={l.id} onClick={()=>p.route('leads',l.id)}>{l.name}</button>)}</div>)}</div></section>}
 {!!recovery.length&&<section className="ent-panel"><h3>Follow-up and missed visits</h3>
 {recovery.map(x=><div key={x.lead.id} className="ent-row"><span>{x.lead.name} · {x.missed?'No-show':'Follow-up due'} · {x.date}</span><button onClick={()=>p.route('leads',x.lead.id)}>Review inquiry</button></div>)}</section>}
 {!!duplicates.length&&<section className="ent-panel"><h3>Possible duplicate records ({duplicates.length})</h3><p>Review identities before merging. No records are automatically changed.</p>{duplicates.slice(0,20).map(r=><div className="ent-row" key={r.id}>{r.name} · {r.kind==='students'?'Student':'Inquiry'}<button onClick={()=>p.route(r.kind,r.id)}>Review</button></div>)}</section>}
 {section==='outreach'&&<section className="ent-panel"><div className="ent-row"><div><h3>Partnership follow-up</h3><p>Review saved organizations, referrals and due contacts in the existing outreach engine.</p></div>{moduleAllowed(p.role,'growth')&&<button className="ent-primary" onClick={()=>p.route('growth')}>Open outreach pipeline <ArrowRight size={16}/></button>}</div>{partners.slice(0,8).map(r=><div key={r.id} className="ent-row ent-item"><span><b>{r.name}</b><small>{r.relationshipStage||r.status} · Next contact {r.nextContact||'not scheduled'}</small></span>{moduleAllowed(p.role,'partners')&&<button onClick={()=>p.route('partners',r.id)}>Partner list</button>}</div>)}{!partners.length&&<p>No saved partners for this campus. Open the outreach pipeline or partner list to add your first organization.</p>}</section>}
 {section==='marketing'&&<section className="ent-panel"><div className="ent-row"><h3>Campaign attribution</h3><button onClick={()=>newItem('Campaign')}>New campaign <Plus size={14}/></button></div>{!items.some(r=>r.workType==='Campaign')&&<p>No campaigns yet. Create a campaign and use its title as the inquiry source to measure recorded attribution.</p>}{items.filter(r=>r.workType==='Campaign').map(r=><div className="ent-row" key={r.id}><b>{r.name}</b><span>{leads.filter(l=>l.source===r.name).length} recorded inquiries</span><button onClick={()=>setEdit({...r})}>Campaign & QR</button></div>)}</section>}
 {section==='automation'&&<Controls rows={p.records} campus={p.campus.id} open={setEdit} create={newItem}/>}
 {section==='automation'&&<section className="ent-panel"><div className="ent-row"><h3>Campus inventory</h3><button onClick={()=>newItem('Inventory item')}>Register stock</button></div>
 <div className="ent-fields">
 <label>Report category<select value={stockView.options.category} onChange={e=>{drill('');stockView.change('category',e.target.value)}}><option value="">All categories</option>{inventoryTypes.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Inventory exceptions<select value={stockView.options.attention} onChange={e=>{drill('');stockView.change('attention',e.target.value)}}><option value="">All items</option><option value="low">At or below reorder point</option><option value="out">Checked out</option><option value="order">Open orders</option></select></label>
 <label>Group inventory by<select value={stockView.options.group} onChange={e=>{drill('');stockView.change('group',e.target.value)}}><option>Category</option><option>Vendor</option></select></label>
 </div>
 <div className="ent-tools"><button onClick={()=>stockView.save()}>Save inventory report</button><button onClick={()=>{drill('');stockView.save(true)}}>Reset report</button>
 {detailRows.length>0&&<a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)} download={'inventory-'+p.date+'.csv'}>Download filtered stock</a>}</div>
 <p role="status">{stockView.message} {detailRows.length} stock codes · {detailRows.filter(r=>r.low).length} at or below reorder point · {detailRows.filter(r=>r.pending).length} with open orders</p>
 <div className="ent-tools">{Array.from(groups).map(([group,count])=><button key={group} aria-pressed={activeGroup===group} onClick={()=>drill(group===activeGroup?'':group)}>{group} · {count}</button>)}</div>
 {detailRows.map(({item,available,out,pending})=>{
  return <div className="ent-row" key={item.id}><button onClick={()=>setEdit({...item})}>{item.sku} · {item.name}</button><span>{available} on hand · reorder at {item.minimum}</span><span>{out} checked out</span>
  {available<=item.minimum&&(pending?<span>Order pending</span>:<button onClick={()=>{setEdit({id:uid(),kind:'enterprise-work',campusId:p.campus.id,status:'Open',workType:'Purchase order',section:'finance',due:p.date,linkedId:item.id,name:'Replenish '+item.sku,details:item.vendor||''})}}>Request replenishment</button>)}</div>;
 })}</section>}
 {section==='research'&&manager&&items.filter(r=>r.status==='Complete'&&r.reviewedAt&&['Community opportunity','Recruitment event'].includes(r.workType)).map(r=><section className="ent-panel" key={r.id}><h3>{r.name}</h3><ResearchEvent item={r} day={p.date} calendar={()=>p.route('calendar')}/></section>)}
 {section==='office'&&<><FrontDesk {...p}/><DeskChecks key={p.campus.id} {...p}/></>}

 <section className="ent-panel"><div className="ent-row"><div><h3>{section==='marketing'?'Campaign & content queue':section==='outreach'?'Partner follow-ups':({registrar:'Record exceptions & approval requests',finance:'Finance review requests',hr:'HR requests & reviews',research:'Research findings & reviews',office:'Office requests',automation:'Management review proposals',recruiting:'Recruiting follow-ups'} as Record<string,string>)[section]||'Department requests'}</h3><p>{open.length} active · {items.filter(r=>r.status==='Complete').length} completed</p></div><button className="ent-primary" onClick={()=>newItem()}><Plus size={16}/> {section==='registrar'?'New record review':'New item'}</button></div>
 {items.length>0&&<><div className="ent-fields"><label>Search<input value={search} onChange={x=>setSearch(x.target.value)} placeholder="Find a work item"/></label><label>Status<select value={filter} onChange={x=>setFilter(x.target.value)}>{['All','Open','In review','Complete','Cancelled'].map(t=><option key={t}>{t}</option>)}</select></label></div>
 <div className="ent-fields">{(['owner','deadline','type'] as const).map((k,i)=><label key={k}>{['Responsibility','Deadline filter','Work type'][i]}<select value={savedQueue.options[k]} onChange={e=>{mark([]);savedQueue.change(k,e.target.value)}}>{[['Everyone','Assigned to me','Unassigned'],['Any deadline','Due today','Overdue'],['All types',...types]][i].map(t=><option key={t}>{t}</option>)}</select></label>)}
 <button onClick={()=>savedQueue.save()}>Save queue view</button><span role="status">{savedQueue.message}</span></div>
 <p>{queue.length} matching · {queue.filter(x=>status(x)&&x.due&&x.due<p.date).length} overdue</p>
 {manager&&!!selectedMail.length&&<div className="ent-row"><label>Delegate selected correspondence<select value={delegate} onChange={x=>assign(x.target.value)}><option value="">Choose employee</option>{p.records.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(p.campus.id)&&enterpriseAdmissions.includes(x.accessRole)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><button disabled={!delegate||p.busy||selectedMail.length>60} onClick={delegateMail}>Reassign {selectedMail.length}</button><button onClick={()=>mark([])}>Clear selection</button></div>}
 {queue.map(r=><div className="ent-row ent-item" key={r.id}>{manager&&r.workType==='Correspondence'&&status(r)&&<input aria-label={'Select '+r.name} type="checkbox" checked={marked.includes(r.id)} onChange={e=>mark(e.target.checked?[...marked,r.id]:marked.filter(id=>id!==r.id))}/>}<div><b>{r.name}</b><small>{r.workType} · {r.status}{r.due?' · Due '+r.due:''}</small></div><button onClick={()=>setEdit({...r})}>Open</button>{manager&&!['hr','finance'].includes(section)&&<button disabled={p.busy} onClick={()=>task(r)}>{tasks.some(t=>t.id==='ent-task:'+r.id)?'Task exists':'Create review task'}</button>}</div>)}{!queue.length&&<p>No requests match these filters.</p>}</>}{!items.length&&<p>{({registrar:"No record exceptions are waiting for review. Use the student directory above for routine student record updates.",finance:"No finance review requests. Use Tuition & Balances to review actual accounts or Funding Approvals for sponsor authorizations.",research:"No research findings are awaiting review. Use the Document Center for school resources or record a source for review here.",hr:"No HR requests. Use the employee directory, credentials and payroll tools for daily personnel work.",marketing:"No campaigns have been recorded yet. Start a campaign or content draft above.",office:"No office requests recorded. Create a request only when follow-up is needed.",automation:"No management review proposals recorded. Use the reporting and controls above.",recruiting:"No manual follow-up requests. Review the live recruiting pipeline above.",outreach:"No partner follow-up requests. Open partner records to manage relationships."} as Record<string,string>)[section]||"No review requests recorded."}</p>}
 {msg&&<p role="status">{msg}</p>}</section>{items.length>0&&<button onClick={handoff}>Prepare shift handoff</button>}
 {edit&&<section className="ent-panel ent-editor" id="enterprise-work-editor"><div className="ent-row"><h3>{edit.revision?'Edit work item':'New work item'}</h3><button onClick={()=>setEdit(null)}>Close</button></div><div className="ent-fields"><label>Type<select disabled={!!edit.revision||edit.section!==section} value={edit.workType} onChange={x=>change('workType',x.target.value)}>{(workTypes[edit.section]||types).filter(t=>!['Desk checklist','Sponsor allocation'].includes(t)&&(t!=='Correspondence'||p.role!=='Front desk')&&(t!=='Visitor check-in'||!!edit.revision)&&(manager||t!=='Purchase order')&&(p.role!=='Front desk'||t!=='Student support request')).map(t=><option key={t}>{t}</option>)}</select></label><Field label="Title" value={edit.name} onChange={v=>change('name',v)}/><Field label="Due date" type="date" value={edit.due} onChange={v=>change('due',v)}/><label>Status<select value={edit.status} onChange={x=>change('status',x.target.value)}>{['Open','In review','Complete','Cancelled'].map(t=><option key={t}>{t}</option>)}</select></label>{(section==='research'||section==='marketing'||section==='outreach')&&<Field label={section==='marketing'?'Public campaign destination (HTTPS)':'Original source link (HTTPS)'} value={edit.sourceUrl} onChange={v=>change('sourceUrl',v)}/>} {section==='research'&&edit.workType!=='Shift handoff'&&<>
 <Field label="Discovery date" type="date" value={edit.sourceDate} onChange={v=>change('sourceDate',v)}/>
 <Field label="Publication date if known" type="date" value={edit.publishedDate} onChange={v=>change('publishedDate',v)}/>
 <Field label="Relevance" value={edit.relevance} onChange={v=>change('relevance',v)}/>
 <Field label="Recommended action" value={edit.recommendation} onChange={v=>change('recommendation',v)}/>
 </>}
 <label>{edit.workType==='Student support request'?'Case manager':'Assigned employee'}<select value={edit.assignedTo||''} onChange={e=>change('assignedTo',e.target.value)}>
 <option value="">Unassigned</option>
 {p.records.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(p.campus.id)&&(edit.workType!=='Workflow rule'||['Campus manager','Regional admin'].includes(x.accessRole))&&permittedWork(x.accessRole,{...edit,assignedTo:x.id},x.id)&&(!['Student support request','Correspondence'].includes(edit.workType)||manager||x.id===p.employeeId)&&(edit.workType!=='Approval request'||enterpriseManagers.includes(x.accessRole))).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
 </select></label>
 <ProcessForm item={edit} rows={p.records} set={setEdit}/>
 {fieldIssue&&<p role="status">{fieldIssue}</p>}
 <ControlEditor day={p.date} campus={p.campus.id} item={edit} rows={p.records} change={change}/>
 {edit.workType==='Inventory item'&&<ResourceEditor item={edit} rows={p.records} change={change}/>}
 {edit.workType==='Approval request'&&<>
 <label>Request category<select value={edit.category||''} onChange={e=>change('category',e.target.value)}><option value="">Choose category</option>{requestTypes.map(c=><option key={c}>{c}</option>)}</select></label>
 <Field label="Decision rationale" value={edit.outcome} onChange={v=>change('outcome',v)}/>
 <p>Save as In review first. Only the assigned independent manager may approve (Complete) or decline (Cancelled). Decisions do not change attendance, payments or training. {edit.reviewedAt&&'Reviewed '+edit.reviewedAt}</p>
 </>}
 {edit.workType==='Correspondence'&&<Correspondence edit={edit} rows={p.records} set={setEdit} manager={manager} route={p.route}/>}
 {edit.workType==='Student support request'&&<>
 <label>Case category<select value={edit.category||''} onChange={e=>change('category',e.target.value)}><option value="">Choose category</option>{['Complaint','Investigation','Financial concern','Remediation','Other'].map(c=><option key={c}>{c}</option>)}</select></label>
 <Field label="Resolution outcome" value={edit.outcome} onChange={v=>change('outcome',v)}/>
 </>} {edit.workType==='Enrollment forecast'?<>
 {assumptions.map((title,i)=><Field key={title} label={title} value={edit.assumptions?.[i]} type="number" onChange={v=>change('assumptions',assumptions.map((_,j)=>i===j?v:edit.assumptions?.[j]??''))}/>)}
 <p role="status">Forecast only · {projection?<>Revenue ${projection.revenue.toFixed(2)} · Operating result ${projection.profit.toFixed(2)} · Break-even seats {projection.seats??'unreachable'} · Ad ROI {projection.roi===null?'undefined without spend':projection.roi.toFixed(1)+'%'}</>:'Complete the assumptions. Attributed enrollments cannot exceed total enrollments.'}</p>
 </>:edit.section==='finance'&&<Field label="Proposed / reviewed amount ($)" type="number" value={edit.amount} onChange={v=>change('amount',v)}/>} {edit.workType==='Purchase order'?<label>Stock item<select disabled={!!edit.revision} value={edit.linkedId||''} onChange={e=>change('linkedId',e.target.value)}><option value="">Select</option>{p.records.filter(x=>x.kind==='enterprise-work'&&x.workType==='Inventory item'&&x.campusId===p.campus.id).map(x=><option key={x.id} value={x.id}>{x.sku} · {x.name}</option>)}</select></label>:p.role!=='Front desk'&&['recruiting','outreach','registrar','finance','office'].includes(section)&&<label>Linked record<select disabled={!!edit.revision&&edit.workType==='Correspondence'} value={edit.linkedId||''} onChange={x=>change('linkedId',x.target.value)}><option value="">None</option>{[...students,...leads,...partners].map(r=><option key={r.id} value={r.id}>{r.name} · {r.kind}</option>)}</select></label>}</div><label>{section==='research'?'Finding':'Notes / next action'}<textarea value={edit.details||''} onChange={x=>change('details',x.target.value)} placeholder="Keep sensitive documents and personal evidence in the approved secure records."/></label>{section==='marketing'&&edit.workType==='Campaign'&&<MarketingQR item={edit}/>} {section==='finance'&&<p>Planning and review only; use the payment center for actual charges, receipts and reconciliations.</p>}{section==='hr'&&<p>Do not record medical information or private personnel documents here.</p>}{section==='automation'&&<p>Management review creates one internal follow-up task. No external messages or certifications run automatically.</p>}<button className="ent-primary" disabled={!!fieldIssue||p.busy||!edit.name.trim()} onClick={save}>Save work item</button></section>}</>
}
function RegistrarDirectory(p:P&{students:R[]}){
 const [query,find]=useState(''),[state,filter]=useState('All');
 const statuses=Array.from(new Set(p.students.map(s=>s.status))).sort();
 const rows=p.students.filter(s=>(state==='All'||s.status===state)&&[s.name,s.studentId,s.studentNumber,s.id,p.records.find(c=>c.id===s.classId)?.name].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));
 return <section className="ent-panel"><div className="ent-row"><div><h2>Student records directory</h2><p>Open a student profile to review enrollment, training, documents and status. Use record reviews below only for exceptions.</p></div><button onClick={()=>p.route('students')}>Student roster <ArrowRight size={16}/></button></div>
 <div className="ent-fields"><label>Find a student<input value={query} onChange={e=>find(e.target.value)} placeholder="Name, student number or cohort"/></label><label>Student status<select value={state} onChange={e=>filter(e.target.value)}><option>All</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label></div>
 <p>{rows.length} of {p.students.length} students in {p.campus.name}</p>{rows.map(s=><div className="ent-row ent-item" key={s.id}><div><b>{s.name}</b><small>{s.status} · {p.records.find(c=>c.id===s.classId)?.name||'No cohort assigned'}</small></div><button onClick={()=>p.route('students',s.id)}>Open profile</button>{moduleAllowed(p.role,'document-center')&&<button onClick={()=>p.route('document-center',s.id)}>Student files</button>}</div>)}{!rows.length&&<p>{p.students.length?'No students match these filters.':'No students have been assigned to this campus yet. Use Admissions & Enrollment to start a profile.'}</p>}</section>;
}

export default function Enterprise(p:P){
 const section=enterpriseSections.find(s=>s.id===p.section&&s.roles.includes(p.role));if(!section)return <section className="ent-panel">This department is outside your role.</section>;
 const descriptions:Record<string,string>={catalyst:'Review demand, find partners and convert opportunities into campus follow-ups.',enrollment:'Start an application, verify requirements and guide students through enrollment.',recruiting:'Manage inquiries, contact follow-ups and event signups.',research:'Review verified sources, school resources and campus intelligence.',outreach:'Manage relationships, referral handoffs and community outreach.',marketing:'Create campaign plans, QR links, content drafts and track inquiry attribution.',registrar:'Manage student records, protected documents, badges and portal access.',finance:'Review tuition, payments, invoices and approved funding.',office:'Coordinate appointments, staff messages and campus requests.',hr:'Manage employee records, credentials, schedules and payroll.',automation:'Review campus performance, alerts, reports and management actions.'};
 const tools=section.tools.filter(t=>moduleAllowed(p.role,t)).map(id=>schoolSections.flatMap(s=>s.pages).find(q=>q.id===id)).filter(Boolean);
 return <div className="ent"><div className="ent-header"><div><small>{p.campus.name} · Administration</small><h1>{section.id==='research'?'Research findings & reviews':section.name}</h1><p>{descriptions[section.id]}</p></div></div>
 {p.section==='enrollment'&&p.role!=='Front desk'&&<div className="ent-tools"><button aria-pressed={!!p.prospects} onClick={()=>p.route('enterprise','recruiting')}>Prospects &amp; follow-ups</button><button aria-pressed={!p.prospects} onClick={()=>p.route('enterprise','enrollment')}>Enrollment 360</button></div>}
 {p.section==='enrollment'&&!p.prospects&&enterpriseManagers.includes(p.role)&&<CapacityWindow {...p}/>}
 {tools.length>0&&p.section!=='catalyst'&&<section className="ent-tool-panel" aria-label={section.name+' tools'}><div className="ent-tools">{tools.map(q=>q&&<button key={q.id} onClick={()=>p.route(q.id)}><span><b>{displayNameForPage(q.id)}</b><small>{q.id==='finance'?'Search posted student charges, receipts and balances':q.help}</small></span><ArrowRight size={16}/></button>)}</div></section>}
 {p.section==='catalyst'?<Catalyst key={p.topic} {...p}/>:p.section==='enrollment'?(p.prospects||p.role==='Front desk'?<WorkDesk key="recruiting" {...p} section="recruiting"/>:<Enrollment {...p}/>):<WorkDesk key={p.section} {...p}/>}</div>
}
