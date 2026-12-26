import {useEffect,useState} from 'react';
export default function ProviderCheck({service,settings}:{service:string;settings:{name:string;configured:boolean}[]}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [offline,setOffline]=useState(false),[history,record]=useState<string[]>([]);
 useEffect(()=>{
  const update=()=>setOffline(!navigator.onLine);
  update();window.addEventListener('offline',update);window.addEventListener('online',update);
  return ()=>{window.removeEventListener('offline',update);window.removeEventListener('online',update)};
 },[]);
 function report(text:string){setMessage(text);record(old=>[text,...old].slice(0,5))}
 async function check(){
  setBusy(true);setMessage('Checking current connection…');
  try{
   const response=await fetch('/api/integrations',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({service})});
   const data=await response.json();
   if(!response.ok){report('Check unavailable. Verify sign-in and permissions.');return}
   if(!['Operational','Configured','Blocked','Disconnected'].includes(data.state)||typeof data.detail!=='string'||!Number.isFinite(Date.parse(data.checkedAt)))throw Error();
   report(data.state+' · '+data.detail+' · '+new Date(data.checkedAt).toLocaleString());
  }catch{report('Connection check unavailable. Retry.')}finally{setBusy(false)}
 }
 return <section><h4>Secure configuration</h4>
 <p>In <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare</a>, open Workers &amp; Pages → ktws-academy-independent → Settings → Variables and Secrets. Add each missing setting as a Secret. Keep credential values out of school records. Refresh connection statuses after deployment.</p>
 <p>{settings.length>0&&settings.every(x=>x.configured)?'Configured':settings.some(x=>x.configured)?'Blocked · incomplete settings':'Disconnected'}</p>
 <button type="button" disabled={busy||offline} onClick={check}>{busy?'Checking…':service==='fmcsa-tpr'?'Test local signing':'Test provider and sender'}</button>
 <p role="status">{offline?'Device offline. Reconnect before checking the provider.':message}</p>
 {history.length>0&&<details><summary>Recent checks in this panel ({history.length})</summary>
 <ol>{history.map((text,i)=><li key={i}>{text}</li>)}</ol>
 <button type="button" onClick={()=>{record([]);setMessage('')}}>Clear check history</button></details>}</section>;
}
