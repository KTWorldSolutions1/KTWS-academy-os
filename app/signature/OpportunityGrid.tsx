import {useState,type ReactNode} from 'react';
import {opportunityDates,visibleOpportunities} from '../../lib/catalyst';
import type {RecordData as R} from '../../lib/training';

export default function OpportunityGrid({rows,campus,related,columns,children}:{
 rows:R[];campus:string;related:R[];columns:string;children:(row:R)=>ReactNode
}){
 const [checked,check]=useState<string[]>([]),[focus,open]=useState(''),[only,limit]=useState(false);
 const selected=visibleOpportunities(rows,campus,checked);
 const list=only&&selected.length?selected:rows;
 const current=list.find(x=>x.id===focus)||list[0];
 const dates=current?opportunityDates(current,related):[];
 const fields=columns==='Compact'?[]:columns==='Research'?['territory','origin']:['territory','due'];
 return <>
 <div className="ent-tools">
 <button disabled={!rows.length} onClick={()=>check(rows.map(r=>r.id))}>Select visible</button>
 <button disabled={!selected.length} aria-pressed={only} onClick={()=>limit(!only)}>{only?'Show all matches':'Review selection'} ({selected.length})</button>
 <button disabled={!checked.length} onClick={()=>{check([]);limit(false)}}>Clear selection</button>
 </div>
 {selected.length>0&&<p role="status">{selected.length} selected · {selected.filter(r=>r.status==='In review').length} awaiting review · {selected.filter(r=>r.status==='Complete').length} complete</p>}
 {current&&<div className="op-split">
 <div className="op-grid" role="region" aria-label="Opportunity list" tabIndex={0}>
 <table><thead><tr><th>Select</th><th>Opportunity</th><th>Stage</th>{fields.map(k=><th key={k}>{k}</th>)}</tr></thead>
 <tbody>{list.map(r=><tr key={r.id} data-active={current.id===r.id}>
 <td><input type="checkbox" aria-label={'Select '+r.name} checked={checked.includes(r.id)} onChange={e=>{check(e.target.checked?[...checked,r.id]:checked.filter(id=>id!==r.id));if(only&&selected.length===1)limit(false)}}/></td>
 <td><button aria-pressed={current.id===r.id} onClick={()=>open(r.id)} onKeyDown={e=>{
 if(!['ArrowDown','ArrowUp'].includes(e.key))return;
 e.preventDefault();
 const row=e.currentTarget.closest('tr');
 const next=e.key==='ArrowDown'?row?.nextElementSibling:row?.previousElementSibling;
 const button=next?.querySelector('button');button?.focus();button?.click();
 }}>{r.name}</button></td><td>{r.status}</td>{fields.map(k=><td key={k}>{r[k]||'—'}</td>)}</tr>)}</tbody></table></div>
 <section key={current.id} aria-label="Opportunity details">{children(current)}
 {dates.length>0&&<details><summary>Recorded activity</summary><ol>{dates.map((x,i)=><li key={i}><time>{x.date}</time> · {x.label}</li>)}</ol></details>}
 </section></div>}
 </>;
}
