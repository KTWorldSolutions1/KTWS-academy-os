'use client';
import {documentRequest,clearDocumentRequest} from './financial-documents';
import {useState,useEffect} from 'react';
import type {RecordData as R} from '../lib/training';
import {instructionHours,today} from '../lib/training';
import {sponsorshipRoom,invoiceIssue,invoicePrintable,BILLABLE_FUNDERS} from '../lib/funding-invoices';
import {FileText,Printer,ShieldCheck,Plus} from 'lucide-react';
type Props={records:R[];role:string;busy:boolean;demo:boolean;saveMany:(rows:R[])=>Promise<boolean>};
function addDays(start:string,n:number){const d=new Date(start+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export default function FundingInvoices({records,role,busy,demo,saveMany}:Props){
 const [campusId,setCampusId]=useState(''),[selected,setSelected]=useState(''),[activeDraft,setDraft]=useState<R|null>(null),[feedback,setFeedback]=useState('');
 const campuses=records.filter(x=>x.kind==='campuses'&&x.status==='Active');
 const campus=campuses.find(x=>x.id===campusId)||campuses[0];
 const draft=activeDraft?.campusId===campus?.id?activeDraft:null;
 const students=records.filter(x=>x.kind==='students'&&x.campusId===campus?.id&&!['Withdrawn'].includes(x.status));
 const student=students.find(x=>x.id===selected)||students[0];
 const invoices=records.filter(x=>x.kind==='funding-invoices'&&x.campusId===campus?.id).sort((a,b)=>String(b.issueDate||b.createdAt||'').localeCompare(a.issueDate||a.createdAt||''));
 const [filter,filterBy]=useState('All'),[query,find]=useState(documentRequest);
 useEffect(clearDocumentRequest,[]);
 const awards=records.filter(r=>r.kind==='sponsorships'&&r.campusId===campus?.id&&r.status==='Authorized');
 const reviews=managerReviews(records,campus?.id);
 const visible=invoices.filter(x=>(filter==='All'||filter===x.status||reviews.some(r=>r.invoiceId===x.id&&(filter==='Allocation pending'&&r.status==='In review'||filter==='Disputes'&&r.status==='Open'||filter==='Overdue allocations'&&r.status!=='Complete'&&r.due<today()))||filter==='Due for review'&&x.status!=='Void'&&x.dueDate<=today())&&
  [x.invoiceNumber,x.funder,students.find(s=>s.id===x.studentId)?.name].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 const manager=['Owner','Regional admin','Campus manager'].includes(role);
 function create(award?:R){
  const room=award?sponsorshipRoom(award,records,today()):null;
  const student=room?.student||students.find(x=>x.id===selected)||students[0];
  if(!student||award&&!room)return;
  setSelected(student.id);
  const date=today();
  setDraft({id:crypto.randomUUID(),kind:'funding-invoices',campusId:student.campusId,studentId:student.id,
   name:'Training invoice • '+student.name,status:'Draft',invoiceNumber:'LS-'+date.replaceAll('-','')+'-'+crypto.randomUUID().slice(0,6).toUpperCase(),
   issueDate:date,dueDate:addDays(date,30),fundingType:BILLABLE_FUNDERS.includes(student.fundingType)?student.fundingType:'WIOA',
   funder:student.fundingAgency||'',billingContact:'',amount:Number(student.approvedFundingAmount||student.tuition||0),
   description:'Class A CDL training tuition',authorizationRef:student.fundingAuthorizationRef||'',
   ...(award&&room?{sponsorshipId:award.id,authorizationRef:award.authorizationNumber,funder:room.agency.name,amount:'',description:'',fundingType:BILLABLE_FUNDERS.includes(student.fundingType)?student.fundingType:''}:{}),
   authorizationVerified:false,notes:'Pricing is subject to the actual case manager approval and school enrollment terms.'});
  setFeedback('');
 }
 async function persist(){
  if(!draft)return;
  const problem=invoiceIssue(draft,records);if(problem){setFeedback(problem);return;}
  if(!manager&&draft.status!=='Draft'){setFeedback('Only management can approve or mark invoices manually issued.');return;}
  if(await saveMany([draft])){setFeedback(demo?'Fictional invoice saved in sample mode. Not sent.':'Invoice saved in school records. No billing email or payment was sent.');setDraft(null);}
  else setFeedback('Invoice could not be saved; check the workspace message.');
 }
 function print(row:R){
  const s=records.find(x=>x.kind==='students'&&x.id===row.studentId),camp=campuses.find(x=>x.id===row.campusId);
  if(!s||!camp)return;
  const cls=records.find(x=>x.kind==='classes'&&x.id===s.classId);
  const html=invoicePrintable(row,s,camp,cls,{classroom:instructionHours(s,'Classroom'),yard:instructionHours(s,'Yard'),road:instructionHours(s,'Road')});
  const win=window.open('','_blank');if(!win){setFeedback('Allow print pop-ups, then use Print/Save as PDF.');return;}
  win.document.write(html);win.document.close();
 }
 return <section className="panel funding-invoice-center"><div className="sectionhead"><div><p>Verify the agency authorization. Deliver saved invoices through an approved secure channel.</p></div><FileText size={26}/></div>
 <div className="formgrid"><label>Campus<select value={campus?.id||''} onChange={e=>{setCampusId(e.target.value);setSelected('');setDraft(null);setFeedback('');find('');filterBy('All');}}>{campuses.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Student<select value={student?.id||''} disabled={!!draft} onChange={e=>setSelected(e.target.value)}>{!students.length&&<option value="">No enrolled students</option>}{students.map(s=><option value={s.id} key={s.id}>{s.name} · {s.fundingType||'Funding unknown'}</option>)}</select></label></div>
 <details><summary>Campus funding deadline report</summary>
 <p>Invoice face values by sponsor program. These figures do not represent paid balances or collections.</p>
 {BILLABLE_FUNDERS.map(program=>{
  const issued=invoices.filter(x=>x.fundingType===program&&x.status!=='Void');
  return issued.length?<div className="reportrow" key={program}><b>{program}</b><span>{issued.length} invoices · {issued.reduce((a,x)=>a+Number(x.amount||0),0).toLocaleString('en-US',{style:'currency',currency:'USD'})} · {issued.filter(x=>x.dueDate&&x.dueDate<=today()).length} due dates reached</span></div>:null;
 })}
 {!invoices.some(x=>x.status!=='Void')&&<p>No current campus invoices.</p>}</details>
 {['Owner','Campus manager'].includes(role)&&<details><summary>Sponsor billing review · {awards.length} authorizations</summary>
 <p>Available authorization excludes amounts on existing invoices, including drafts. It does not establish a payment or outstanding tuition balance.</p>
 {awards.map(a=>{
  const room=sponsorshipRoom(a,records,today());
  const pupil=students.find(x=>x.id===a.studentId);
  return <div key={a.id} className="reportrow"><div><b>{pupil?.name||'Student status needs review'}</b>
   {room?<p>{room.agency.name} · {room.reserved.length} invoices · {(room.cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'})} remaining authorization</p>:<p>Review dates, sponsoring agency and verified evidence before billing.</p>}</div>
   {room&&pupil&&room.cents>0&&<button disabled={busy||!!draft} onClick={()=>create(a)}>Prepare linked invoice</button>}</div>
 })}
 </details>}
 <button className="primary" disabled={busy||!student||!!draft} onClick={()=>create()}><Plus size={18}/> Create student funding invoice</button>
 <p className="footnote">Do not treat funding as guaranteed. Amounts and authorization numbers must match a real case manager approval before management approval. Issued status means staff confirms delivery outside this app; it is not an electronic receipt or payment verification.</p>
 {draft&&<div className="vault-upload"><h3>{draft.name} — {draft.status}</h3>
  {!draft.sponsorshipId&&['Owner','Campus manager'].includes(role)&&awards.filter(a=>a.studentId===draft.studentId).map(a=>{
  const room=sponsorshipRoom(a,records,today(),draft.id);
  return room&&room.cents>0?<button key={a.id} onClick={()=>setDraft({...draft,sponsorshipId:a.id,funder:room.agency.name,authorizationRef:a.authorizationNumber,authorizationVerified:false,status:'Draft'})}>Link {room.agency.name} · {a.authorizationNumber}</button>:null;
 })}
 {draft.sponsorshipId&&<p>Linked authorization · Enter the actual service and approved invoice amount. Management confirmation is still required.</p>}
 {manager&&!demo&&<ChargeComparison key={draft.id+draft.studentId} invoice={draft} change={id=>setDraft({...draft,ledgerChargeId:id})}/>}
 <div className="formgrid"><label>Invoice number<input value={draft.invoiceNumber||''} onChange={e=>setDraft({...draft,invoiceNumber:e.target.value})}/></label>
 <label>Funding type<select value={draft.fundingType} onChange={e=>setDraft({...draft,fundingType:e.target.value})}><option value="">Choose funding type</option>{BILLABLE_FUNDERS.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Funding agency / billed organization<input readOnly={!!draft.sponsorshipId} value={draft.funder||''} onChange={e=>setDraft({...draft,funder:e.target.value})}/></label>
 <label>Agency billing contact or reference<input value={draft.billingContact||''} onChange={e=>setDraft({...draft,billingContact:e.target.value})}/></label>
 <label>Authorized tuition amount ($)<input type="number" min="0" step="0.01" value={draft.amount??''} onChange={e=>setDraft({...draft,amount:Number(e.target.value)})}/></label>
 <label>Training/service description<input value={draft.description||''} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
 <label>Invoice date<input type="date" value={draft.issueDate||''} onChange={e=>setDraft({...draft,issueDate:e.target.value})}/></label>
 <label>Due date<input type="date" value={draft.dueDate||''} onChange={e=>setDraft({...draft,dueDate:e.target.value})}/></label>
 <label>Funding authorization number<input readOnly={!!draft.sponsorshipId} value={draft.authorizationRef||''} onChange={e=>setDraft({...draft,authorizationRef:e.target.value})}/></label>
 <label>Status<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}><option>Draft</option>{manager&&<><option>Approved</option><option>Issued — manually confirmed</option><option>Void</option></>}</select></label></div>
 {manager&&<label className="checkboxlabel"><input type="checkbox" checked={!!draft.authorizationVerified} onChange={e=>setDraft({...draft,authorizationVerified:e.target.checked})}/> I reviewed the school's actual written funding authorization for this student, agency and amount.</label>}
 <div className="reportactions"><button className="primary" disabled={busy} onClick={persist}><ShieldCheck size={16}/> Save invoice record</button><button onClick={()=>print(draft)}><Printer size={16}/> Preview / print draft</button><button onClick={()=>setDraft(null)}>Close</button></div></div>}
 {feedback&&<p className="notice" role="status">{feedback}</p>}
 <h3>Invoices at this campus</h3>
 <div className="formgrid"><label>Find student, agency or invoice<input type="search" value={query} onChange={e=>find(e.target.value)}/></label>
 <label>Invoice queue<select value={filter} onChange={e=>filterBy(e.target.value)}>{['All','Due for review',...(manager?['Allocation pending','Disputes','Overdue allocations']:[]),'Draft','Approved','Issued — manually confirmed','Void'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <p role="status">{visible.length} matching invoices · {visible.filter(x=>x.status==='Draft').length} awaiting review. A due date alone does not establish nonpayment.</p>{invoices.length===0&&<p className="muted">No school funding invoices saved.</p>}
 {visible.map(x=><div className="vault-doc-row" key={x.id}><div><b>{x.invoiceNumber} · {x.funder||'Funder pending'} · {Number(x.amount||0).toLocaleString('en-US',{style:'currency',currency:'USD'})}</b><small>{records.find(s=>s.id===x.studentId)?.name} · {x.status} · {x.issueDate}</small></div><div>{manager&&!demo&&x.ledgerChargeId&&!draft&&<ChargeComparison invoice={x} records={records} save={saveMany} busy={busy}/>}<button onClick={()=>print(x)}><Printer size={16}/> Print</button>{x.status==='Draft'&&(manager||!x.ledgerChargeId)&&(!x.sponsorshipId||['Owner','Campus manager','Enrollment specialist'].includes(role))&&<button disabled={!!draft} onClick={()=>{setSelected(x.studentId);setDraft({...x})}}>Edit</button>}</div></div>)}
 </section>;
}

import {activeReviews,reviewReason} from '../lib/sponsor-review';
import {creditedPayment,dollar} from '../lib/student-payments';
function managerReviews(records:R[],campusId:string){
 return activeReviews(records).filter(x=>x.campusId===campusId);
}
function ChargeComparison({invoice,change,records,save,busy}:{invoice:R;change?:(id:string)=>void;records?:R[];save?:Props['saveMany'];busy?:boolean}){
 const [receipts,setReceipts]=useState<any[]>([]);
 const [rows,show]=useState<R[]|null>(null),[error,report]=useState(''),[loading,wait]=useState(false);
 async function read(){
  wait(true);report('');show(null);
  try{
   const res=await fetch('/api/billing?purpose=invoice&studentId='+encodeURIComponent(invoice.studentId),{cache:'no-store'});
   if(!res.ok)throw Error();
   const body=await res.json();
   if(body.student!==invoice.studentId||body.campus!==invoice.campusId||!Array.isArray(body.charges))throw Error();
   setReceipts(body.receipts||[]);show(body.charges);
  }catch{report('Unable to verify the campus ledger. Check access and retry.')}
  finally{wait(false)}
 }
 const charge=rows?.find(x=>x.id===invoice.ledgerChargeId);
 return <div><button type="button" disabled={loading} onClick={read}>{loading?'Loading ledger…':rows?'Refresh comparison':'Compare tuition ledger'}</button>
 {error&&<p role="alert">{error}</p>}
 {rows&&change&&<label>Linked campus charge<select value={invoice.ledgerChargeId||''} onChange={e=>change(e.target.value)}>
 <option value="">No charge linked</option>
 {invoice.ledgerChargeId&&!charge&&<option value={invoice.ledgerChargeId}>Unavailable charge</option>}
 {rows.map(x=><option key={x.id} value={x.id}>{x.description} · {x.dueDate} · {dollar(x.amountCents)} · {x.id.slice(-8)}</option>)}</select></label>}
 {rows&&!rows.length&&<p>No open charges for this student at this campus.</p>}
 {rows&&invoice.ledgerChargeId&&!charge&&<p role="alert">Linked charge unavailable. Review the ledger before billing.</p>}
 {charge&&<div><strong>{charge.description} · {dollar(charge.amountCents)}</strong>
 <p>Net receipts {dollar(charge.receiptPaidCents)} · Historical credit {dollar(charge.historicalCreditCents)} · Outstanding {dollar(charge.outstandingCents)}</p>
 <p>Charge balance less this invoice {dollar(charge.outstandingCents-Math.round(Number(invoice.amount)*100))}. This comparison includes all payers. Verify sponsor remittance separately.</p></div>}
 {rows&&save&&records&&invoice.status==='Issued — manually confirmed'&&<AllocationReview invoice={invoice} receipts={receipts.filter(p=>p.charge_id===invoice.ledgerChargeId)} records={records} save={save} busy={!!busy} open={!!charge}/>}
 </div>
}

function AllocationReview({invoice,receipts,records,save,busy,open}:{invoice:R;receipts:any[];records:R[];save:Props['saveMany'];busy:boolean;open:boolean}){
 const [feedback,say]=useState('');
 const active=activeReviews(records);
 const cases=records.filter(x=>x.kind==='enterprise-work'&&x.workType==='Sponsor allocation'&&x.invoiceId===invoice.id&&x.campusId===invoice.campusId);
 const reserved=(id:string)=>active.filter(x=>x.paymentId===id).reduce((n,x)=>n+x.cents,0);
 const issue=(r:R)=>open?reviewReason(receipts.find(x=>x.id===r.paymentId),reserved(r.paymentId)):'Charge unavailable';
 const approved=cases.filter(x=>x.status==='Complete'&&!issue(x)).reduce((n,x)=>n+x.cents,0);
 async function submit(form:HTMLFormElement,status:string,prior?:R){
  const data=new FormData(form);
  const row=prior||{kind:'enterprise-work',workType:'Sponsor allocation',section:'finance',id:crypto.randomUUID(),campusId:invoice.campusId,linkedId:invoice.studentId,invoiceId:invoice.id,paymentId:data.get('receipt'),cents:Math.round(Number(data.get('amount'))*100),due:data.get('due'),name:'Sponsor review'};
  say('');
  const ok=await save([{...row,status,reviewNote:data.get('note')}]);
  if(ok)form.reset();
  say(ok?'Review recorded. Refresh comparison for current receipt credit.':'Review not saved. Check the workspace error and refresh the ledger.');
 }
 const note=<label>Review note or remittance reference<input name="note" required maxLength={500}/></label>;
 const available=receipts.filter(p=>open&&!reviewReason(p,reserved(p.id))&&creditedPayment(p)>reserved(p.id)&&!cases.some(c=>c.paymentId===p.id&&c.status!=='Cancelled'));
 return <section aria-label="Sponsor allocation review"><h4>Sponsor allocation review</h4>
 <p>Approved at last comparison {dollar(approved)} · Invoice amount awaiting attribution {dollar(Math.round(Number(invoice.amount)*100)-approved)}</p>
 <p>Check the sponsor remittance before proposing a match. Review decisions do not post money, reverse payments or submit disputes to providers.</p>
 {available.length?<form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget,'In review')}}>
 <label>Confirmed receipt<select name="receipt" required defaultValue=""><option value="">Choose receipt</option>{available.map(p=><option key={p.id} value={p.id}>{p.provider} · {p.created.slice(0,10)} · {p.id.slice(-8)} · {dollar(creditedPayment(p)-reserved(p.id))} available</option>)}</select></label>
 <label>Proposed allocation ($)<input name="amount" type="number" min="0.01" step="0.01" required/></label>
 <label>Review deadline<input type="date" name="due" required/></label>{note}
 <button disabled={busy}>Request independent review</button></form>:<p>No further eligible confirmed receipts.</p>}
 {cases.map(c=><details key={c.id+c.revision}><summary>{c.status==='Open'?'Disputed':c.status} · {dollar(c.cents)} · due {c.due} · {c.paymentId.slice(-8)} {c.status!=='Cancelled'&&issue(c)}</summary>
 {c.history.map((h:R,i:number)=><p key={i}>{h.at} · {h.actor} · {h.status} · {h.note}</p>)}
 {c.status!=='Cancelled'&&<form onSubmit={e=>{e.preventDefault();const action=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;if(action)void submit(e.currentTarget,action.value,c)}}>
 {note}{c.status==='Complete'?<button disabled={busy} value="Open">Open internal dispute</button>:<>
 <button disabled={busy||!!issue(c)} value="Complete">Approve allocation</button>
 <button disabled={busy} value="Cancelled">Reject and release</button></>}</form>}</details>)}
 <p role="status">{feedback}</p></section>
}
