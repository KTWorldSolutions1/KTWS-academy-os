'use client';
import {useEffect,useRef,useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {ShieldCheck,UserPlus,KeyRound} from 'lucide-react';
type Props={records:R[];role:string;demo:boolean;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>};
const roles=['School owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant','Front desk','Instructor'] as const;
export default function PilotAccess({records,role,demo,busy,saveMany}:Props){
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[accessRole,setAccessRole]=useState<string>('Campus manager'),[campusIds,setCampusIds]=useState<string[]>([]),[notice,setNotice]=useState(''),[error,setError]=useState(''),[activationLink,setActivationLink]=useState(''),[sending,setSending]=useState(false),[targetId,setTargetId]=useState(''),[copyStatus,setCopyStatus]=useState('');
 const [logins,setLogins]=useState<Record<string,{username:string,state:string}>|null>(null);
 useEffect(()=>{
  if(demo||role!=='Owner'||sending)return;
  const controller=new AbortController();
  fetch('/api/accounts/manage',{cache:'no-store',signal:controller.signal}).then(async r=>{
   if(!r.ok)throw Error();setLogins(await r.json());
  }).catch(()=>{if(!controller.signal.aborted)setLogins(null);});
  return ()=>controller.abort();
 },[demo,role,sending,records]);
 async function manage(r:R,action:string){
  if(!window.confirm(action+' login for '+r.name+'? '+(action==='Suspend'?'All sessions and activation links will be revoked.':'This clears the sign-in retry limit only.')))return;
  setTargetId(r.id);setActivationLink('');setError('');setNotice('');setSending(true);
  try{
   const response=await fetch('/api/accounts/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({staffId:r.id,action})});
   if(!response.ok)throw Error();setNotice(action==='Suspend'?'Login suspended.':'Sign-in retries restored.');
  }catch{setError('Unable to change access. Refresh and check account status.');}finally{setSending(false);}
 }
 const resultRef=useRef<HTMLDivElement>(null),linkRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(targetId&&(notice||error||activationLink||sending))resultRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[targetId,notice,error,activationLink,sending]);
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const allStaff=records.filter(r=>r.kind==='staff');
 const staff=allStaff.filter(r=>r.status==='Active');
 const block=(r:R)=>demo?'Return to saved school records first.':r.email&&!/^\S+@\S+\.\S+$/.test(String(r.email||''))?'Enter a valid email in the employee record.':r.email&&staff.some(other=>other.id!==r.id&&other.email?.trim().toLowerCase()===r.email.trim().toLowerCase())?'Resolve duplicate active employee emails before activation.':!roles.includes(r.accessRole)?'Assign a valid access role.':r.accessRole!=='School owner'&&!(r.campusIds||[]).length?'Assign a campus to this employee.':'';
 if(role!=='Owner')return <p className="notice">Only the school owner may create pilot users or grant regional cross-campus access.</p>;
 async function add(activateNow=false){
  setTargetId('');setCopyStatus('');setError('');setNotice('');setActivationLink('');
  if(demo){setError('Return to saved school records first.');return;}
  if(!name.trim()||!/^\S+@\S+\.\S+$/.test(email.trim())||(accessRole!=='School owner'&&!campusIds.length)){setError('Enter a name, valid email and a campus for non-owner users.');return;}
  const matches=allStaff.filter(s=>String(s.email||'').trim().toLowerCase()===email.trim().toLowerCase());
  if(matches.length>1){setError('Multiple employee records share this email. Resolve the duplicate in Employees & access first.');return;}
  const existing=matches[0];
  if(existing&&!activateNow){setError('This employee already exists. Use Save & create activation link to review and update the existing record, or edit it in Employees & access.');return;}
  if((existing||accessRole==='School owner')&&!window.confirm((existing?'Update the existing employee':'Create a new employee')+' for '+email.trim()+' as '+accessRole+'? '+(accessRole==='School owner'?'This grants full access to real school records at every campus.':'Confirm the role and campus assignments.')))return;
  const assigned=accessRole==='School owner'?campuses.map(c=>c.id):campusIds;
  const r:R={...existing,id:existing?.id||crypto.randomUUID(),kind:'staff',name:existing?.name||name.trim(),email:email.trim().toLowerCase(),campusIds:assigned,status:'Active',accessRole,position:existing?.position||(accessRole==='School owner'?'School owner':'Academy OS team member'),department:existing?.department||'School operations'};
  if(await saveMany([r])){setNotice('Pilot user saved. Generate their secure 30-minute activation link below.');setName('');setEmail('');setCampusIds([]);if(activateNow)await invite(r.id);}
  else setError('Could not save user. Verify owner access and school validation.');
 }
 async function invite(staffId:string,byEmail=false){
  setTargetId(staffId);setCopyStatus('');setError('');setNotice('');setActivationLink('');
  if(demo){setError('Pilot invitations require the saved owner workspace, not practice mode.');return;}
  if(byEmail){const target=staff.find(s=>s.id===staffId);if(!target||!window.confirm('Email a single-use account invitation to '+target.email+' with role '+target.accessRole+'?'))return;}
  setSending(true);
  try{const res=await fetch('/api/accounts/invite',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(20000),body:JSON.stringify({staffId,...(byEmail?{delivery:'Email',confirmSend:true}:{})})});let body:any;try{body=await res.json();}catch{throw Error('The account server did not return a valid response (HTTP '+res.status+'). Refresh and try again.');}
   if(!res.ok)throw Error(body.error||'Could not create activation (HTTP '+res.status+')');
   if(!byEmail&&(!body.link||!String(body.link).includes('#token=')))throw Error('The server did not provide an activation link. No link is available to share.');
   if(byEmail)setNotice('School email provider accepted the invitation for '+body.recipient+'. Check their inbox or spam folder. The link expires after 30 minutes.');else{setActivationLink(String(body.link||''));setNotice('Username '+body.username+'. One-time activation link created. Share it privately with the authorized employee. It expires after 30 minutes.');}
  }catch(e:any){setError(e?.name==='TimeoutError'?'The activation request timed out. Try again once; only the newest link will work.':e.message||'Activation could not be created.');}finally{setSending(false);}
 }
 async function copyLink(){
  try{await navigator.clipboard.writeText(activationLink);setCopyStatus('Copied. Paste it into a private text to the employee.');}
  catch{linkRef.current?.focus();linkRef.current?.select();setCopyStatus('Automatic copy unavailable. Touch and hold the selected link, then choose Copy.');}
 }
 async function shareLink(){
  try{if(navigator.share){await navigator.share({title:'Private Academy OS activation',text:'Use this single-use link to set your password within 30 minutes.',url:activationLink});setCopyStatus('Share sheet closed. Confirm the recipient received the link.');}else await copyLink();}
  catch(e:any){if(e?.name!=='AbortError')await copyLink();}
 }
 function inviteResult(){
  return <div ref={resultRef} className="pilot-activation" aria-live="polite" style={{width:'100%',boxSizing:'border-box'}}>
   {sending&&<p role="status">Creating secure invitation…</p>}
   {notice&&<p className="notice" role="status">{notice}</p>}
   {error&&<p className="error" role="alert">{error}</p>}
   {activationLink&&<><b><KeyRound size={16}/> Private activation link — expires in 30 minutes</b><input ref={linkRef} readOnly aria-label="Private activation link" value={activationLink} onFocus={e=>e.currentTarget.select()}/><div className="reportactions"><button type="button" className="primary" onClick={copyLink}>Copy activation link</button><button type="button" onClick={shareLink}>Share / text link</button></div>{copyStatus&&<p role="status">{copyStatus}</p>}<p className="muted">Send only to the intended employee. Generating another link invalidates this one.</p></>}
  </div>;
 }
 return <div className="pilot-access"><section className="panel"><div className="sectionhead"><div><p className="eyebrow">OWNER ACCESS CONTROL</p><h2>Invite Academy OS pilot users</h2><p className="muted">Create individual accounts for Greensboro, Dallas, Mansfield or future campuses. Every employee receives a personal login; assigned campuses restrict student and funding records. <b>Regional admin</b> provides schoolwide management access and must only be assigned by the owner.</p></div><ShieldCheck size={26}/></div>
 <div className="formgrid"><label>Name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Staff full name"/></label><label>Sign-in email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@organization.com"/></label><label>School role<select value={accessRole} onChange={e=>setAccessRole(e.target.value)}>{roles.map(r=><option key={r}>{r}</option>)}</select></label></div>
 <h3>Assign permitted campuses</h3><div className="pilot-campus-checks">{campuses.map(c=><label className="checkboxlabel" key={c.id}><input type="checkbox" checked={campusIds.includes(c.id)} onChange={e=>setCampusIds(p=>e.target.checked?[...p,c.id]:p.filter(x=>x!==c.id))}/>{c.name} • {c.city||''} {c.state||''}</label>)}</div>
 {accessRole==='School owner'&&<p className="notice">All current and future campuses are included automatically. No campus selection is required for this role.</p>}{['School owner','Regional admin'].includes(accessRole)&&<p className="notice">School owner and regional administrator are privileged cross-campus roles. Staff with this role may access every school's student records and restricted compliance information, regardless of assigned campus selection. Grant only to approved school leadership.</p>}
 <button disabled={busy||sending||demo} onClick={()=>add(false)}><UserPlus size={18}/> Save pilot user</button> <button className="primary" disabled={busy||sending||demo} onClick={()=>add(true)}><KeyRound size={18}/> Save & create activation link</button>{demo&&<p className="notice">Invitations are unavailable in sample mode. Return to saved school records.</p>}
 {(!targetId||!staff.some(r=>r.id===targetId))&&(notice||error||activationLink||sending)?inviteResult():null}
 </section>
 <section className="panel"><h3>Current pilot employees</h3>{staff.map(r=><div key={r.id}><div className="vault-doc-row"><div><b>{r.name}</b><small>{logins?logins[r.id]?.state||'No linked login':'Status unavailable'} {logins?.[r.id]?.username}</small><small>{r.email||'Username only'} • {r.accessRole||'No role'} • {r.accessRole==='School owner'?'All campuses':(r.campusIds||[]).map((id:string)=>campuses.find(c=>c.id===id)?.name||id).join(', ')}</small></div><div><button type="button" disabled={busy||sending||!!block(r)} onClick={()=>invite(r.id)}><KeyRound size={16}/> {sending&&targetId===r.id?'Creating link…':'Activation'}</button> <button disabled={busy||sending||!!block(r)} onClick={()=>invite(r.id,true)} hidden={!r.email}>Email invitation</button> {logins?.[r.id]&&logins[r.id].state!=='Suspended'&&r.accessRole!=='School owner'&&<><button disabled={sending||busy} type="button" onClick={()=>manage(r,'Unlock')}>Unlock</button><button disabled={sending||busy} type="button" onClick={()=>manage(r,'Suspend')}>Suspend</button></>}{block(r)&&<small>{block(r)}</small>}</div></div>{targetId===r.id&&(notice||error||activationLink||sending)?inviteResult():null}</div>)}{!staff.length&&<p className="muted">No pilot users have been created.</p>}<p className="footnote">Practice mode uses fictional local sample data and does not persist changes or share them with other testers. A separate authenticated staging database is recommended before any real student information is made accessible to pilot testers. Use Email invitation to send through the configured school email provider, or Activation to copy a link privately. A provider acceptance is not a delivery receipt.</p></section></div>;
}
