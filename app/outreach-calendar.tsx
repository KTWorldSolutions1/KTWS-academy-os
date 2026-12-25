'use client';
import {useEffect,useState} from 'react';
import type {OutreachEvent} from '../lib/outreach';
export type OutreachItem=OutreachEvent&{id:string;status:string;responses:{name:string;status:string;mine:boolean}[]};
type Scan={date:string;checks:{name:string;status:string;count:number}[]};
type Data={events:OutreachItem[];scan:Scan|null};
export function useOutreach(campusId:string,demo:boolean){
 const [data,setData]=useState<Data>({events:[],scan:null}),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const [version,setVersion]=useState(0);
 useEffect(()=>{setData({events:[],scan:null});setError('');if(!campusId||demo)return;const ac=new AbortController();setLoading(true);fetch('/api/outreach?campusId='+encodeURIComponent(campusId),{signal:ac.signal}).then(async r=>{const v=await r.json();if(!r.ok)throw Error(v.error||'Unable to load outreach');if(!ac.signal.aborted)setData(v);}).catch(e=>{if(!ac.signal.aborted)setError(e.message);}).finally(()=>{if(!ac.signal.aborted)setLoading(false);});return()=>ac.abort();},[campusId,demo,version]);
 async function post(body:any){try{setError('');const r=await fetch('/api/outreach?campusId='+encodeURIComponent(campusId),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),v=await r.json();if(!r.ok)throw Error(v.error||'Unable to save');setVersion(v=>v+1);return true;}catch(e:any){setError(e.message);return false;}}
 return {data,error,loading,post,refresh:()=>setVersion(v=>v+1)};
}
export default function OutreachCalendar({scope,role,demo}:{scope:ReturnType<typeof useOutreach>;role:string;demo:boolean}){
 const [adding,setAdding]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const manage=['Owner','Regional admin','Campus manager'].includes(role);
 async function submit(body:any){setBusy(true);setMessage('');const ok=await scope.post(body);setBusy(false);if(ok)setMessage(body.action==='add'?'Event added for campus review.':'Your internal response is saved. Confirm organizer registration and staff coverage separately.');return ok;}
 return <section className="panel"><div className="sectionhead"><div><h2>Community outreach opportunities</h2><p className="muted">Staff can respond to proposed career fairs, partner events and community networking. Accepting here is an internal intention, not registration, confirmed work hours or permission to recruit.</p></div><button onClick={scope.refresh} disabled={scope.loading||demo}>Refresh</button></div>
 {demo?<p className="muted">Live discovery and staff responses are available in the authenticated campus workspace.</p>:<>
 {scope.scan?<details><summary>Daily discovery · {scope.scan.date}</summary>{scope.scan.checks.map(c=><p key={c.name}>{c.name}: {c.status} ({c.count})</p>)}<small>Only events with explicit structured dates and nearby addresses are imported. Check organizer links for changes.</small></details>:<p className="muted">No completed automatic discovery scan for this campus yet.</p>}
 {scope.loading&&<p role="status">Loading outreach calendar…</p>}{scope.error&&<p className="error" role="alert">{scope.error}</p>}{message&&<p className="notice" role="status">{message}</p>}
 {manage&&<button onClick={()=>setAdding(v=>!v)}>{adding?'Cancel manual entry':'Add organizer event'}</button>}
 {adding&&manage&&<form className="vault-upload" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const event=Object.fromEntries(f.entries());if(await submit({action:'add',event:{...event,endDate:event.endDate||event.date}}))setAdding(false);}}>
 <div className="formgrid"><label>Event name<input name="name" required maxLength={180}/></label><label>Location<input name="location" required maxLength={300}/></label><label>Start date<input name="date" type="date" required/></label><label>Last date (optional)<input name="endDate" type="date"/></label><label>Start time (ET)<input name="start" type="time"/></label><label>End time (ET)<input name="end" type="time"/></label></div>
 <label>Organizer listing URL<input name="sourceUrl" type="url" required placeholder="https://..."/></label><label>Outreach purpose or restrictions<textarea name="description" maxLength={800}/></label><button className="primary" disabled={busy}>Add proposal</button></form>}
 {!scope.loading&&!scope.data.events.length&&<p className="muted">No upcoming outreach proposals for this campus.</p>}
 {scope.data.events.map(event=><div className="vault-doc-row" key={event.id}><div><b>{event.name}</b><small>{event.date}{event.endDate!==event.date?' to '+event.endDate:''}{event.start?' · '+event.start+'–'+event.end+' ET':' · Time to verify'} · {event.location}</small><p>{event.description}</p><a href={event.sourceUrl} target="_blank" rel="noopener noreferrer">Organizer information</a><p><small>{event.responses.length?event.responses.map(x=>x.name+': '+x.status).join(' · '):'Awaiting staff responses'}</small></p></div><div><label>My response<select value={event.responses.find(x=>x.mine)?.status||''} disabled={busy} onChange={e=>{if(e.target.value)submit({action:'respond',eventId:event.id,status:e.target.value});}}><option value="" disabled>Respond</option><option>Interested</option><option>Accept</option><option>Tentative</option><option>Decline</option></select></label></div></div>)}
 </>}
 </section>;
}
