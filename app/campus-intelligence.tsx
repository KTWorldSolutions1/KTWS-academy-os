import IntelligenceActions from './intelligence-actions';
import {useEffect,useState} from 'react';
import type {RecordData as R} from '../lib/training';
export default function CampusIntelligence({records,demo=false}:{records:R[];demo?:boolean}){
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active'),[campusId,setCampusId]=useState('');
 const campus=campuses.find(c=>c.id===campusId)||campuses[0];
 return <><Briefing key={JSON.stringify([campus?.id,demo])} campus={campus} campuses={campuses} demo={demo} setCampusId={setCampusId}/><IntelligenceActions records={records} demo={demo}/></>;
}
function Briefing({campus,campuses,demo,setCampusId}:{campus?:R;campuses:R[];demo:boolean;setCampusId:(id:string)=>void}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState('');
 async function load(){if(!campus||demo)return;try{const r=await fetch('/api/campus-intelligence?campus='+encodeURIComponent(campus.id),{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setData(d);setError('');}catch(e:any){setError(e.message);}}
 useEffect(()=>{setData(null);setSelected('');load();},[campus?.id,demo]);
 async function act(body:any){setBusy(true);setError('');try{const r=await fetch('/api/campus-intelligence?campus='+encodeURIComponent(campus!.id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error);await load();}catch(e:any){setError(e.message);}finally{setBusy(false);}}
 const history=data?.briefings.filter((b:any)=>b.campusId===campus?.id)||[];
 const briefing=history.find((b:any)=>b.id===selected)||history[0];
 const inventory=history.filter((b:any)=>b.metrics?.inventory&&/^\d{4}-\d{2}-\d{2}$/.test(b.day));
 const csv=['Date,Stock codes,Low stock,Low without order,Checked out codes',...inventory.map((b:any)=>{
  const m=b.metrics.inventory;
  return [b.day,...[m.codes,m.low,m.awaitingOrder,m.loanedCodes].map(x=>Number.isSafeInteger(x)?x:'')].join(',');
 })].join('\r\n');
 return <><section className="panel"><h2>Campus Intelligence</h2><p>Daily campus briefing at 6:00 AM local time. Saved reports use recorded campus facts and supplemental training templates. Changes to official sources require verification before anyone treats them as a regulatory alert.</p>
 {demo?<p>Live intelligence is unavailable in the fictional demo. No production requests are made.</p>:<>
 <label>Briefing campus<select disabled={busy} value={campus?.id||''} onChange={e=>setCampusId(e.target.value)}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <button disabled={busy||!campus} onClick={()=>act({action:'generate'})}>{busy?'Checking sources and generating…':'Generate / refresh today’s briefing'}</button><button disabled={busy} onClick={load}>Reload saved history</button>
 {error&&<p role="alert" className="error">{error}</p>}{data&&<><details><summary>Schedule and source monitoring settings</summary><form onSubmit={e=>{e.preventDefault();act({action:'settings',settings:data.settings});}}><label className="checkboxlabel"><input type="checkbox" checked={data.settings.enabled} onChange={e=>setData({...data,settings:{...data.settings,enabled:e.target.checked}})}/>Enable daily 6:00 AM briefing for this campus</label><label>Campus time zone<input value={data.settings.timeZone} onChange={e=>setData({...data,settings:{...data.settings,timeZone:e.target.value}})}/></label><button disabled={busy}>Save schedule</button></form><p>Checks run hourly, with one bounded retry after a failure. Source coverage is listed below; no claim is made that unlisted policies are monitored. AI research and verified urgent alert delivery are not connected in this version.</p></details>
 <label>Briefing history<select value={briefing?.id||''} onChange={e=>setSelected(e.target.value)}>{history.map((b:any)=><option key={b.id} value={b.id}>{b.day} · revision {b.revision}</option>)}</select></label>
 {inventory.length>0&&<details><summary>Inventory trends · {inventory.length} saved briefings</summary>
 <p>Counts are distinct stock codes in each stored briefing. Older reports without inventory data are excluded.</p>
 <a download="campus-inventory-history.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>Export inventory history</a>
 {inventory.map((b:any)=><p key={b.id}><button aria-pressed={b.id===briefing?.id} onClick={()=>setSelected(b.id)}>{b.day}</button> · {b.metrics.inventory.low} low · {b.metrics.inventory.awaitingOrder} without open orders</p>)}
 </details>}
 {!briefing&&<p>No stored briefing yet. Generate one now or wait for the enabled campus schedule.</p>}{briefing&&<article><h3>{briefing.name}</h3><p>Generated {new Date(briefing.generatedAt).toLocaleString()} · {briefing.timeZone} · revision {briefing.revision}. Earlier revisions remain in the audit history.</p>{briefing.sections.map((s:any)=><section key={s.title}><h3>{s.title}</h3><ul>{s.items.map((item:string,i:number)=><li key={i}>{item}</li>)}</ul></section>)}</article>}
 <h3>Latest official-source retrieval checks</h3><p>Retrieval status does not verify legal applicability. HTTP Last-Modified is not a publication or effective date.</p>{data.sources.map((source:any)=><article className="reportrow" key={source.id}><div><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a><p>{source.status} · {source.change_state||'No comparison yet'}</p><small>Last attempt: {source.checked_at||'Not checked'} · Publication/effective dates: not verified</small>{source.error&&<p role="status">{source.error}</p>}</div></article>)}</>}
 </>}
 </section></>;
}
