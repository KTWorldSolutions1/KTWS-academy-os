import {useState} from 'react';
export default function ProviderCheck({service,settings}:{service:string;settings:{name:string;configured:boolean}[]}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function check(){
  setBusy(true);
  try{
   const response=await fetch('/api/integrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service})});
   const data=await response.json();
   setMessage(response.ok?data.state+' · '+data.detail+' · '+new Date(data.checkedAt).toLocaleString():'Check unavailable. Verify sign-in and permissions.');
  }catch{setMessage('Connection check unavailable. Retry.')}finally{setBusy(false)}
 }
 return <section><h4>Secure configuration</h4>
 <p>In <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare</a>, open Workers &amp; Pages → ktws-academy-independent → Settings → Variables and Secrets. Add each missing setting as a Secret. Keep credential values out of school records. Refresh connection statuses after deployment.</p>
 <p>{settings.every(x=>x.configured)?'Configured':settings.some(x=>x.configured)?'Blocked · incomplete settings':'Disconnected'}</p>
 <button type="button" disabled={busy} onClick={check}>{busy?'Checking…':service==='fmcsa-tpr'?'Test local signing':'Test provider and sender'}</button>
 <p role="status">{message}</p></section>;
}
