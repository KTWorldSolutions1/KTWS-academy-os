import {useState} from 'react';
import type {RecordData as R} from '../../lib/training';
import {deskDay,deskId,deskTypes,rounds} from '../../lib/desk-checks';

export function DeskChecks(p:{campus:R;records:R[];busy:boolean;save:(rows:R[])=>Promise<boolean>}){
 const [error,show]=useState('');
 const day=deskDay(p.campus,new Date().toISOString());
 if(!day)return <p>Set a supported campus state before recording daily checks.</p>;
 const history=p.records.filter(x=>x.kind==='enterprise-work'&&x.workType==='Desk checklist'&&x.campusId===p.campus.id);
 const log=(r:R)=><ol>{r.checks.map((c:R)=><li key={c.step}>{c.step} · {c.actor} · {new Date(c.at).toLocaleString()}</li>)}</ol>;
 return <section className="ent-panel"><h3>Daily campus checks · {day}</h3>
 <p>Confirm each step only after you perform it. Use an office request for unresolved issues.</p>
 {deskTypes.map(round=>{
  const id=deskId(p.campus.id,day,round),row=history.find(x=>x.id===id);
  const count=row?.checks.length||0,step=rounds[round][count];
  async function confirm(){
   show('');
   const ok=await p.save([{id,revision:row?.revision,kind:'enterprise-work',section:'office',workType:'Desk checklist',campusId:p.campus.id,round,due:day,confirmStep:step,status:'Open',name:round+' checklist'}]);
   if(!ok)show('Check was not saved. Reload and review the latest confirmations.');
  }
  return <details key={round}><summary>{round} · {count}/{rounds[round].length}</summary>
   {row&&log(row)}
   {step&&<button disabled={p.busy} onClick={confirm}>Confirm · {step}</button>}</details>
 })}
 {error&&<p role="alert">{error}</p>}
 <details><summary>Previous checks</summary>{history.filter(x=>x.due!==day).sort((a,b)=>b.due.localeCompare(a.due)).map(r=><details key={r.id}><summary>{r.name} · {r.status}</summary>{log(r)}</details>)}</details>
 </section>
}
