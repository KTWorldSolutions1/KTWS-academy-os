import {useEffect,useState} from 'react';
export default function MobileApp(){
 const [online,setOnline]=useState(navigator.onLine),[install,setInstall]=useState<any>(null),[waiting,setWaiting]=useState<ServiceWorker|null>(null),[help,setHelp]=useState(false),[error,setError]=useState('');
 const standalone=matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone===true;
 useEffect(()=>{
  const connected=()=>setOnline(navigator.onLine),prompt=(event:Event)=>{event.preventDefault();setInstall(event);};
  addEventListener('online',connected);addEventListener('offline',connected);addEventListener('beforeinstallprompt',prompt);
  let alive=true;let registration:ServiceWorkerRegistration|undefined;
  const check=()=>{if(registration?.waiting&&alive)setWaiting(registration.waiting);};
  if('serviceWorker'in navigator&&!location.pathname.startsWith('/leadership-preview'))navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(r=>{
   registration=r;check();r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',check));
  }).catch(()=>{if(alive)setError('Installation support could not load. You can continue using the website.');});
  return()=>{alive=false;removeEventListener('online',connected);removeEventListener('offline',connected);removeEventListener('beforeinstallprompt',prompt);};
 },[]);
 return <aside className="mobile-app-tools" aria-label="Application connection and installation">
 {!online&&<p role="alert">Offline — reconnect before saving. Records are not available offline.</p>}
 {error&&<p role="status">{error}</p>}
 {!standalone&&<button onClick={async()=>{if(install){await install.prompt();await install.userChoice;setInstall(null);}else setHelp(!help);}}>Install Academy OS</button>}
 {help&&<div role="status"><p><b>iPhone:</b> Open Academy OS in Safari, tap Share, then Add to Home Screen and Open as Web App.</p><p><b>Android:</b> Open in Chrome and choose Install app or Add to Home screen from the browser menu.</p><p>Sign in securely after installation. Camera uploads remain subject to school access and upload settings.</p><button onClick={()=>setHelp(false)}>Close installation help</button></div>}
 {waiting&&<div role="status"><p>An application update is ready. Save your work before reloading.</p><button onClick={()=>{if(!confirm('Have you saved your work? Reloading will discard unsaved edits.'))return;const reload=()=>location.reload();waiting.addEventListener('statechange',()=>{if(waiting.state==='activated')reload();});waiting.postMessage({type:'ACTIVATE_UPDATE'});}}>Reload with update</button></div>}
 </aside>;
}
