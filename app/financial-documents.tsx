import {useState} from 'react';
import {financialPDF,items,usd} from '../lib/financial-documents';

let promptText='';
export function setDocumentRequest(text:string){promptText=text}
export function documentRequest(){return promptText}
export function clearDocumentRequest(){promptText=''}
function save(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export default function FinancialDocuments({accounts,initial='',exportAllowed=false}:{accounts:any[],initial?:string,exportAllowed?:boolean}){
 const [query,setQuery]=useState(initial),[error,setError]=useState('');
 const week=new Date();week.setUTCDate(week.getUTCDate()-(week.getUTCDay()+6)%7);
 const terms=query.toLowerCase().replace(/\b(print|pull|the|latest|for|show|me|all|generate|an|this|cohort|student.s|outstanding|balance|received|week|payments?|receipts?|invoices?|unpaid)\b/g,' ').replace(/[$,?.]$/,'').replace(/[$,]/g,'').split(/\s+/).filter(Boolean);
 const matches=accounts.flatMap(a=>{
  const all=items(a);
  return all.filter(r=>{
   if(/\b(receipts?|payments?)\b/i.test(query)&&r.title!=='Receipt')return false;
   if(/\binvoices?\b/i.test(query)&&r.title!=='Invoice')return false;
   if(/\b(unpaid|outstanding)\b/i.test(query)&&!r.balance)return false;
   if(/this week/i.test(query)&&(!r.date||r.date<week.toISOString().slice(0,10)))return false;
   const index=[a.name,a.campus,a.cohort,a.sponsor,r.id,r.date,...r.lines].join(' ').toLowerCase();
   return terms.every(t=>index.includes(t));
  }).map(r=>({a,r,all}));
 }).sort((x,y)=>String(y.r.date||'').localeCompare(x.r.date||''));
 async function verify(a:any,rows:any[]){
  const response=await fetch(a.self?'/api/student/portal':'/api/billing?studentId='+encodeURIComponent(a.id),{cache:'no-store'});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(data.student.id!==a.id||data.student.name!==a.name)throw Error();
  const current=items(a.self?data.student.documents:data.documents);
  if(current.length!==items(a).length||!rows.every(r=>current.some(v=>JSON.stringify(v)===JSON.stringify(r))))throw Error();
  return data;
 }
 const [sending,setSending]=useState(false);
 async function emailPortal(a:any,r:any){
  if(sending||a.self||!exportAllowed)return;
  setSending(true);
  try{
   const {portalReady}=await verify(a,[r]);
   if(!portalReady){setError('An activated student portal and school email address are required.');return}
   if(!window.confirm('Send a private portal link to the school email on file for '+a.name+'? No financial details will be included.'))return;
   const res=await fetch('/api/communications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    id:crypto.randomUUID(),studentId:a.id,channel:'Email',confirmSend:true,subject:'School document available',
    body:'Sign in to your student account to view your school documents. '+location.origin+'/?view=student-payments'
   })});
   const result=await res.json();
   setError(result.warning||result.error||result.record?.status||'Check message history before retrying.');
  }catch{setError('Refresh the ledger and check message history before retrying.')}
  finally{setSending(false)}
 }
 async function download(a:any,rows:any[],title:string){
  setError('');
  try{
   await verify(a,rows);
   const lines=rows.flatMap(r=>[r.title+' #'+r.id,...r.lines,'']);
   if(title==='Statement')lines.push('Total outstanding '+usd(rows.reduce((sum,r)=>sum+(r.balance||0),0)));
   const bytes=await financialPDF(a.name,title,lines);
   save(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),title+'-'+(title==='Statement'?'account':rows[0].id)+'.pdf');
  }catch{setError('Unable to render this document. Refresh the ledger and check account permissions or character support.')}
 }
 function exportRows(){
  const data=[['Student','Campus','Cohort','Type','ID','Due or received','USD','Outstanding USD'],...matches.map(({a,r})=>[a.name,a.campus,a.cohort,r.title,r.id,r.date,r.amount/100,r.balance==null?'':r.balance/100])];
  const csv=data.map(row=>row.map(value=>'"'+String(value??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n');
  save(new Blob([csv],{type:'text/csv'}),'school-documents.csv');
 }
 return <section id="my-financial-documents" className="panel" style={{overflowWrap:'anywhere'}}><h3>Invoices &amp; receipts</h3>
 <label>Find financial documents<input type="search" placeholder="Name, charge ID, date, amount or unpaid invoices" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <p>{matches.length} matches · Open PDF to print. Invoice IDs follow posted charges. Refunds, disputes and reversals require staff review.</p>
 {error&&<p role="alert">{error}</p>}
 {exportAllowed&&!!matches.length&&<button type="button" onClick={exportRows}>Export matches</button>}
 <div style={{maxHeight:340,overflow:'auto'}}>{matches.map(({a,r,all})=><article key={r.title+r.id}>
 <b>{a.name} · {r.title} #{r.id} · {usd(r.amount)}</b>
 <p>{r.lines.join(' · ')}</p>
 <button type="button" onClick={()=>download(a,[r],r.title)}>{r.title} PDF</button>
 <button type="button" onClick={()=>download(a,all,'Statement')}>Statement PDF</button>
 {exportAllowed&&!a.self&&<button type="button" disabled={sending} onClick={()=>emailPortal(a,r)}>Email secure portal link</button>}
 </article>)}</div></section>
}
