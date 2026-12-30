'use client';
import {useEffect,useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {dollar,studentBalance} from '../lib/student-payments';
type Balance=ReturnType<typeof studentBalance>;
type Props={records:R[];campus:string;demo:boolean;onNavigate:(page:string,id?:string)=>void;initialStudentId?:string};
export default function TuitionBalances({records,campus,demo,onNavigate,initialStudentId}:Props){
 const students=records.filter(r=>r.kind==='students').sort((a,b)=>a.name.localeCompare(b.name));
 const [search,setSearch]=useState(''),[filter,setFilter]=useState('All'),[accounts,setAccounts]=useState<Balance[]|null>(null),[error,setError]=useState(''),[refresh,reload]=useState(0);
 useEffect(()=>{if(initialStudentId)setSearch(students.find(s=>s.id===initialStudentId)?.name||'');},[initialStudentId]);
 useEffect(()=>{
  setAccounts(null);setError('');
  if(demo){setAccounts(students.map(s=>studentBalance(s as R&{campusId:string},s.demoBilling?.charges||[],s.demoBilling?.payments||[])));return;}
  if(campus==='__legacy__'){setAccounts([]);return;}
  const controller=new AbortController();
  fetch('/api/billing?purpose=balances'+(campus==='All campuses'?'':'&campus='+encodeURIComponent(campus)),{cache:'no-store',signal:controller.signal})
   .then(async r=>{const d=await r.json();if(!r.ok||!Array.isArray(d.accounts))throw Error(d.error||'Ledger could not be loaded.');setAccounts(d.accounts);})
   .catch(e=>{if(e.name!=='AbortError')setError(e.message||'Ledger unavailable.');});
  return ()=>controller.abort();
 },[campus,demo,records,refresh]);
 const map=new Map((accounts||[]).map(a=>[a.studentId,a]));
 const status=(a:Balance|undefined)=>!a?'Unavailable':!a.chargeCount?'Not posted':a.outstandingCents>0?'Balance due':'Settled';
 const rows=students.filter(s=>{
  const cohort=records.find(c=>c.id===s.classId),a=map.get(s.id);
  return [s.name,s.studentId,s.studentNumber,s.id,s.fundingType,s.status,cohort?.name,cohort?.startDate].join(' ').toLowerCase().includes(search.trim().toLowerCase())&&(filter==='All'||accounts!==null&&filter===status(a));
 });
 const total=(k:'tuitionCents'|'totalCents'|'receiptCents'|'historicalCents'|'outstandingCents')=>students.reduce((sum,s)=>sum+(map.get(s.id)?.[k]||0),0);
 const legacy=records.filter(r=>r.kind==='finance');
 return <div><section className="panel"><div className="sectionhead"><div><h2>Tuition & Balances</h2><p className="muted">Every student in the selected campus, with posted charges and reconciled balances from the Student Payment Center. Historical settlements are separate from confirmed receipts.</p></div><button onClick={()=>reload(n=>n+1)}>Refresh balances</button></div>
 {error?<p role="alert" className="error">{error} No balance amounts are assumed.</p>:accounts===null?<p role="status">Loading posted billing accounts…</p>:<div className="ent-grid ent-metrics">{([['Posted tuition','tuitionCents'],['All posted charges','totalCents'],['Confirmed receipts','receiptCents'],['Historical settlement','historicalCents'],['Outstanding','outstandingCents']] as const).map(([name,key])=><div key={key}><small>{name}</small><strong>{dollar(total(key))}</strong></div>)}</div>}
 <div className="formgrid"><label>Search students<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, student number, cohort or funding"/></label><label>Account status<select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Balance due</option><option>Settled</option><option>Not posted</option><option>Unavailable</option></select></label></div>
 <p className="muted">{rows.length} of {students.length} students · Includes graduates and withdrawn students with historical accounts.</p>
 <div style={{overflowX:'auto'}}><table><thead><tr><th>Student</th><th>Funding on profile</th><th>Posted tuition</th><th>Confirmed receipts</th><th>Historical credit</th><th>Balance due</th><th>Account</th></tr></thead><tbody>{rows.map(s=>{const a=map.get(s.id),known=accounts!==null&&a?.chargeCount;return <tr key={s.id}><td><b>{s.name}</b><small style={{display:'block'}}>{s.status} · {records.find(c=>c.id===s.classId)?.name||'No cohort'}</small></td><td>{s.fundingType||'Not recorded'}</td><td>{known?dollar(a!.tuitionCents):'—'}</td><td>{known?dollar(a!.receiptCents):'—'}</td><td>{known?dollar(a!.historicalCents):'—'}</td><td>{known?dollar(a!.outstandingCents):'—'}{known&&a!.pendingCents>0&&<small style={{display:'block'}}>{dollar(a!.pendingCents)} pending</small>}</td><td>{accounts!==null?<small>{status(a)}</small>:<small>Unavailable</small>}<button onClick={()=>onNavigate('student-payments',s.id)}>Open account</button></td></tr>})}</tbody></table></div>
 {!rows.length&&<p>{students.length?'No students match your search. Clear the filters to see all student accounts.':'No student profiles in this campus. Open Students to review the roster.'}</p>}
 <p className="footnote">Not posted means there is no active posted charge; it does not mean paid in full. Unavailable means no authorized campus account was returned. Profile funding is not proof of sponsor approval.</p></section>
 {legacy.length>0&&<details className="panel"><summary>Legacy manual finance records ({legacy.length}) — not included in posted balances</summary>{legacy.map(r=><div className="reportrow" key={r.id}><div><b>{r.name}</b><small>{r.status} · {typeof r.amount==='number'?dollar(Math.round(r.amount*100)):'Amount not recorded'}</small></div></div>)}</details>}</div>;
}
