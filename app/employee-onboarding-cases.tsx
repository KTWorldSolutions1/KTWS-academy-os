import {useEffect,useState} from 'react';
import {ArrowLeft,RefreshCcw,ShieldCheck,UserPlus,ClipboardList} from 'lucide-react';
import EmployeeOnboardingReview from './employee-onboarding-review';
type Case={id:string;campusId:string;name:string;email:string;jobTitle:string;startDate:string;status:string;createdAt:string;};
type Campus={id:string;name:string;status:string;};
export default function EmployeeOnboardingCases({role}:{role:string}){
 const [cases,setCases]=useState<Case[]>([]),[campuses,setCampuses]=useState<Campus[]>([]);
 const [form,setForm]=useState({name:'',email:'',phone:'',jobTitle:'',campusId:'',startDate:'',offerAccepted:false});
 const [loading,setLoading]=useState(true),[working,setWorking]=useState(false),[invitationsEnabled,setInvitationsEnabled]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 async function load(){
  setLoading(true);setError('');
  try{
   const [a,b]=await Promise.all([fetch('/api/employee-onboarding',{cache:'no-store'}),fetch('/api/records',{cache:'no-store'})]);
   const data=await a.json();if(!a.ok)throw Error(data.error||'Unable to load onboarding cases.');
   setCases(data.cases||[]);setInvitationsEnabled(data.invitationsEnabled===true);
   if(b.ok){const d=await b.json();setCampuses((d.records||[]).filter((x:any)=>x.kind==='campuses'&&x.status==='Active').map((x:any)=>({id:x.id,name:x.name,status:x.status}))); }
  }catch(e:any){setError(e.message)}finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[]);
 async function submit(e:React.FormEvent){e.preventDefault();setWorking(true);setMessage('');setError('');
 try{
  const r=await fetch('/api/employee-onboarding',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',...form,acceptedOfferAt:new Date().toISOString()})});
  const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to open case');
  setMessage('Hiring case created. Confidential employee invitations and forms remain locked until verified release acceptance.');
  setForm({name:'',email:'',phone:'',jobTitle:'',campusId:form.campusId,startDate:'',offerAccepted:false});await load();
 }catch(e:any){setError(e.message)}finally{setWorking(false)}
 }
 async function invite(id:string){
  setWorking(true);setMessage('');setError('');
  try{
   const r=await fetch('/api/employee-onboarding/invitations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({caseId:id})});
   const d=await r.json();if(!r.ok||!d.invited)throw Error(d.error||('Invitation delivery incomplete: email '+d.delivery?.email+', SMS '+d.delivery?.sms));
   setMessage('Both invitation providers accepted the messages. Delivery is not equivalent to recipient receipt.');
   await load();
  }catch(e:any){setError(e.message)}finally{setWorking(false)}
 }
 const mayCreate=['Owner','Regional admin','Campus manager'].includes(role);
 return <main className="employee-onboarding" style={{minHeight:'100vh',padding:'clamp(16px,3vw,38px)',fontFamily:'Inter,system-ui,sans-serif',background:'#eef3f8',color:'#19354b'}}>
 <div style={{maxWidth:1150,margin:'0 auto'}}>
 <header className="onboarding-page-header" style={{display:'flex',justifyContent:'space-between',gap:15,flexWrap:'wrap'}}>
 <div><small style={{color:'#3177a5',letterSpacing:2,fontWeight:700}}>LONE STAR · EMPLOYEE OPERATIONS</small><h1 style={{margin:'6px 0'}}>Employee Onboarding Center</h1><p>Accepted offers, campus ownership and accountable next steps.</p></div>
 <div className="onboarding-actions"><button onClick={()=>location.assign('/')} style={button}><ArrowLeft size={17}/> Academy OS</button><button onClick={()=>void load()} style={button}><RefreshCcw size={17}/> Refresh</button></div>
 </header>
 <div style={{background:'#e2eff8',border:'1px solid #b6cfe0',borderRadius:12,padding:16,margin:'16px 0'}} role="note"><strong>Secure launch in stages:</strong> This screen records non-financial hiring-case details only. Invitation delivery is only available after school security and signing acceptance. Confidential documents can be uploaded and reviewed only after approved security gates; electronic signature certification, automated payroll activation and bundled PDF exports remain separate release tasks. Do not paste identity numbers or bank details into the fields.</div>
 {message&&<p role="status" style={{color:'#18715e'}}>{message}</p>}
 {error&&<p role="alert" style={{color:'#a62c36'}}>{error}</p>}
 <div className={mayCreate?'onboarding-case-layout':'onboarding-case-layout queue-only'}>
 {mayCreate&&<section style={panel}><h2 className="onboarding-panel-title"><UserPlus size={22}/> Open a hiring case</h2><p className="onboarding-panel-intro">Only after the candidate officially accepts the offer. This is not the employment application.</p>
 <form className="onboarding-case-form" onSubmit={submit}>
 <label style={field}>Employee name<input required minLength={2} maxLength={120} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} style={input}/></label>
 <label style={field}>Employee email<input required type="email" maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} style={input}/></label>
 <label style={field}>Telephone (optional)<input maxLength={40} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} style={input}/></label>
 <label style={field}>Position<input required minLength={2} maxLength={160} value={form.jobTitle} onChange={e=>setForm({...form,jobTitle:e.target.value})} style={input}/></label>
 <label style={field}>Campus<select required style={input} value={form.campusId} onChange={e=>setForm({...form,campusId:e.target.value})}><option value="">Select an authorized campus</option>{campuses.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
 <label style={field}>Expected start date<input required type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})} style={input}/></label>
 <label style={{display:'flex',gap:9,alignItems:'flex-start',fontSize:14}}><input type="checkbox" required checked={form.offerAccepted} onChange={e=>setForm({...form,offerAccepted:e.target.checked})}/> I confirm the candidate has officially accepted the employment offer.</label>
 <button type="submit" disabled={working||!campuses.length} style={{...button,background:'#176fa8',color:'#fff'}}>{working?'Saving…':'Create case'}</button>
 </form></section>}
 <section style={panel}><h2 className="onboarding-panel-title"><ClipboardList size={22}/> Active onboarding queue</h2>
 {loading?<p className="onboarding-queue-empty">Loading authorized hiring cases…</p>:cases.length===0?<p className="onboarding-queue-empty">No hiring cases available for your campus.</p>:<div style={{display:'grid',gap:10}}>{cases.map(c=><article key={c.id} style={{padding:14,border:'1px solid #d6e3eb',borderRadius:12}}><strong>{c.name}</strong><p style={{margin:'6px 0',fontSize:14}}>{c.jobTitle} · {campuses.find(x=>x.id===c.campusId)?.name||c.campusId}</p><p style={{margin:'4px 0',fontSize:13,color:'#567083'}}>Start {c.startDate} · {c.email}</p><span style={{fontSize:13,fontWeight:700,color:'#3177a5'}}>{c.status}</span>{role==='Campus manager'&&invitationsEnabled&&c.status==='Draft'&&<div style={{marginTop:12}}><button type="button" disabled={working} style={button} onClick={()=>void invite(c.id)}>Send secure email + SMS invitation</button></div>}{invitationsEnabled&&<EmployeeOnboardingReview caseId={c.id} role={role} status={c.status} onChange={()=>void load()}/>}</article>)}</div>}
 <div style={{display:'flex',alignItems:'start',gap:10,marginTop:20,padding:12,background:'#f2f7fb',borderRadius:12,fontSize:13}}><ShieldCheck size={21}/> Manager approval and privacy isolation rules apply. Completion of this queue does not activate an employee or satisfy I-9 verification.</div>
 <button type="button" onClick={()=>location.assign('/onboarding-demo')} style={{...button,marginTop:16}}>Open interactive onboarding demonstration</button>
 </section></div></div></main>;
}
const panel:React.CSSProperties={background:'#fff',border:'1px solid #dce6ed',borderRadius:16,padding:22,boxShadow:'0 3px 18px rgba(20,50,80,.05)'};
const field:React.CSSProperties={display:'grid',gap:6,fontSize:14,fontWeight:600};
const input:React.CSSProperties={border:'1px solid #b9cddb',padding:12,borderRadius:10,font:'inherit',width:'100%',boxSizing:'border-box'};
const button:React.CSSProperties={display:'inline-flex',alignItems:'center',gap:8,padding:'11px 15px',fontWeight:700,border:'1px solid #cbdde9',background:'white',color:'#1f4f70',borderRadius:10,cursor:'pointer'};
