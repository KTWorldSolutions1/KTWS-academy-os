import QRCode from 'qrcode';
import {useEffect,useState} from 'react';
import type {RecordData as R} from '../../lib/training';

export default function FrontDesk({campus,records,date,save,busy,route}:{campus:R;records:R[];date:string;save:(rows:R[])=>Promise<boolean>;busy:boolean;route:(page:string)=>void}){
 const [code,show]=useState(''),[message,say]=useState('');
 const staff=records.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(campus.id));
 const visits=records.filter(x=>x.kind==='appointments'&&x.date===date&&x.campusId===campus.id&&['Scheduled','Confirmed'].includes(x.status));
 const entries=records.filter(x=>x.kind==='enterprise-work'&&x.section==='office'&&x.workType==='Visitor check-in'&&x.campusId===campus.id);
 useEffect(()=>{
  const url=new URL('/',location.origin);
  url.search=new URLSearchParams({surface:'enterprise',section:'office',campus:campus.id}).toString();
  QRCode.toDataURL(url.href,{width:180,margin:2}).then(show).catch(()=>say('QR generation unavailable. Use the signed-in office workspace.'));
 },[campus.id]);
 async function check(form:HTMLFormElement){
  const fields=new FormData(form),appointmentId=String(fields.get('appointment')||''),hostId=String(fields.get('host')||'');
  const id=crypto.randomUUID();
  const entry={id,kind:'enterprise-work',section:'office',workType:'Visitor check-in',name:String(fields.get('visitor')).trim(),due:date,campusId:campus.id,status:'Open',appointmentId,hostId,details:String(fields.get('purpose')||'')};
  if(await save([entry])){form.reset();say('Arrival recorded. The host has an internal front desk task.')}else say('Unable to check in. Verify the visit and host before retrying.');
 }
 return <section className="ent-panel"><div className="ent-row"><h2>Front desk arrivals</h2><button onClick={()=>route('leads')}>Walk-in inquiry</button></div>
 <details><summary>Staff check-in QR</summary>{code&&<img width="180" height="180" src={code} alt="Open the signed-in front desk for this campus"/>}<p>Staff sign-in required. Keep the workstation attended.</p></details>
 <form className="ent-fields" onSubmit={e=>{e.preventDefault();void check(e.currentTarget)}}>
 <label>Visitor name<input required maxLength={120} name="visitor"/></label>
 <label>Purpose<input required maxLength={160} name="purpose"/></label>
 <label>Appointment<select name="appointment"><option value="">Walk-in</option>{visits.filter(x=>!entries.some(e=>e.appointmentId===x.id)).map(x=><option key={x.id} value={x.id}>{x.start} · {x.name}</option>)}</select></label>
 <label>Employee to notify<select name="host" required><option value="">Choose</option>{staff.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <button disabled={busy}>Check in and assign host</button></form>
 <p role="status">{message}</p>
 {entries.filter(x=>x.hostId&&x.status==='Open').map(x=><div key={x.id} className="ent-row"><span>{x.name} · {new Date(x.createdAt).toLocaleString()} · {staff.find(s=>s.id===x.hostId)?.name}</span><button disabled={busy} onClick={()=>save([{...x,status:'Complete'}])}>Record departure</button></div>)}
 </section>;
}
