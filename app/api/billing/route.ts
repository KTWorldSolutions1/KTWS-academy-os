import {accountDocuments} from '../../../lib/financial-documents';
import {tuitionAccount} from '../../../lib/cohort-tuition';
import {campusZone} from '../../../lib/academy-one';
import {canRead,getWorkspaceAccess} from '../../../lib/workspace-access';
import {database} from '../../../lib/storage';
import {campusAllowed} from '../../../lib/enterprise';
import {PAYMENT_ROLES,APPROVAL_ROLES,BILLING_PROVIDERS,calculateStudentLedger,staffBillingChargeRows,chargeIssue,manualPaymentIssue,publicBillingSummary,manualReversalIssue,chargeVoidIssue,billingChargeSelect,studentBalance} from '../../../lib/student-payments';
import {stripeConfig,createStripeCheckout} from '../../../lib/stripe-billing';

const h={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply=(body:any,status=200)=>Response.json(body,{status,headers:h});
const idOk=(value:any)=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value);
const changes=(r:any)=>Number(r?.meta?.changes??r?.changes??0);
const isManager=(role:string)=>APPROVAL_ROLES.includes(role as any);
async function audit(db:any,scope:string,student:string,action:string,actor:string,detail:any){
 await db.prepare('INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),scope,student,action,new Date().toISOString(),JSON.stringify(detail),actor).run();
}
async function studentFor(db:any,access:any,id:string){
 const row:any=await db.prepare("SELECT payload FROM records WHERE owner=? AND id=? AND kind='students'").bind(access.scope,id).first();
 const student=row?JSON.parse(row.payload):null;
 return student&&campusAllowed(access.role,access.campusIds,student,[student])?student:null;
}
export async function GET(req:Request){
 const access=await getWorkspaceAccess();if(!access)return reply({error:'Sign-in required'},401);
 if(!PAYMENT_ROLES.includes(access.role as any))return reply({error:'Student billing is restricted to finance and enrollment staff'},403);
 const studentId=new URL(req.url).searchParams.get('studentId');
 const purpose=new URL(req.url).searchParams.get('purpose');
 if(purpose==='cohort-tuition'||purpose==='documents'||purpose==='balances'){
  const docs=purpose==='documents',balances=purpose==='balances';
  if(docs&&!isManager(access.role))return reply({error:'Manager required'},403);
  const db=database(),funding=canRead(access.role,'sponsorships');
  const requested=balances?new URL(req.url).searchParams.get('campus'):null;
  const authorized=['Owner','Regional admin'].includes(access.role)?null:access.campusIds;
  if(requested&&(!idOk(requested)||authorized&&!authorized.includes(requested)))return reply({error:'Campus unavailable'},403);
  const campuses=requested?[requested]:authorized;
  if(campuses&&!campuses.length)return reply({error:'No campus access'},403);
  const scope=(field:string)=>campuses?' AND '+field+' IN ('+campuses.map(()=>'?').join(',')+')':'';
  const query=(sql:string)=>db.prepare(sql).bind(access.scope,...(campuses||[])).all();
  const [r,c,p]=await Promise.all([
   query("SELECT payload FROM records WHERE owner=? AND kind IN ('students','campuses'"+(funding&&!balances?",'sponsorships'":"")+")"+scope("CASE WHEN kind='campuses' THEN id ELSE json_extract(payload,'$.campusId') END")),
   query(billingChargeSelect+" WHERE c.owner=?"+(docs||balances?'':" AND c.category='Tuition'")+scope('c.campus')),
   query('SELECT p.id,p.created,p.received_at,p.verified_at,p.student,p.campus,p.charge_id,p.amount_cents,p.refunded_cents,p.disputed_cents,p.status,v.id IS NOT NULL AS voided FROM billing_payments p LEFT JOIN billing_payment_reversals v ON v.owner=p.owner AND v.payment_id=p.id WHERE p.owner=?'+scope('p.campus'))
  ]);
  const records=r.results.map((x:any)=>JSON.parse(x.payload));
  if(balances)return reply({accounts:records.filter((s:any)=>s.kind==='students'&&s.campusId).map((s:any)=>studentBalance(s,c.results,p.results))});
  if(docs){
   const accounts=records.filter((s:any)=>s.kind==='students'&&s.campusId).map((s:any)=>{
    const own=(r:any)=>r.student===s.id&&r.campus===s.campusId;
    const sponsor=records.filter((r:any)=>r.kind==='sponsorships'&&r.studentId===s.id&&r.campusId===s.campusId).map((r:any)=>r.funder).join(' ');
    return {id:s.id,name:s.name,campus:records.find((r:any)=>r.kind==='campuses'&&r.id===s.campusId)?.name,cohort:s.classId,sponsor,...accountDocuments(c.results.filter(own),p.results.filter(own))};
   }).filter((a:any)=>a.charges.length);
   return reply({accounts});
  }
  const accounts=records.filter((x:any)=>x.kind==='students'&&x.campusId).map((s:any)=>{
   const campus=records.find((x:any)=>x.kind==='campuses'&&x.id===s.campusId);
   return tuitionAccount(s,c.results,p.results,records,new Date().toLocaleDateString('en-CA',{timeZone:campusZone(campus||{})}));
  });
  return reply({accounts,funding});
 }
 const config=stripeConfig();
 if(!studentId)return reply({stripe:{ready:config.ready,enabled:config.enabled,testMode:config.testMode},methods:BILLING_PROVIDERS,
   notice:'Stripe auto-reconciliation requires a configured account and signed webhooks. Other methods require verified remittance.'});
 if(!idOk(studentId))return reply({error:'Invalid student'},400);
 const db=database(),student=await studentFor(db,access,studentId);
 if(!student)return reply({error:'Student unavailable or outside permitted campus'},403);
 const [cr,pr]=await Promise.all([db.prepare(billingChargeSelect+' WHERE c.owner=? AND c.student=? ORDER BY c.created DESC').bind(access.scope,student.id).all(),
 db.prepare('SELECT p.*,CASE WHEN v.id IS NOT NULL THEN 1 ELSE 0 END AS voided,v.reason AS reversal_reason,v.reversed_at FROM billing_payments p LEFT JOIN billing_payment_reversals v ON v.payment_id=p.id AND v.owner=p.owner WHERE p.owner=? AND p.student=? ORDER BY p.created DESC').bind(access.scope,student.id).all()]);
 const charges=cr.results||[],payments=pr.results||[],summary=calculateStudentLedger(charges,payments);
 if(new URL(req.url).searchParams.get('purpose')==='invoice'){
  if(!isManager(access.role))return reply({error:'Manager required'},403);
  const local=calculateStudentLedger(charges.filter((x:any)=>x.campus===student.campusId),payments.filter((x:any)=>x.campus===student.campusId));
  const receipts=payments.filter((p:any)=>p.campus===student.campusId&&p.status==='Confirmed').map(({id,charge_id,provider,status,amount_cents,disputed_cents,refunded_cents,voided,created}:any)=>({id,charge_id,provider,status,amount_cents,disputed_cents,refunded_cents,voided,created}));
  return reply({campus:student.campusId,student:student.id,charges:staffBillingChargeRows(local),receipts});
 }
 const portal=access.scope==='academy-owner'&&isManager(access.role)&&student.email?
  await db.prepare("SELECT 1 AS ok FROM student_accounts WHERE student=? AND campus=? AND active=1 AND activated_at IS NOT NULL").bind(student.id,student.campusId).first():null;
 return reply({portalReady:!!portal,student:{id:student.id,name:student.name,campus:student.campusId,fundingType:student.fundingType||null},
 documents:accountDocuments(charges.filter((r:any)=>r.campus===student.campusId),payments.filter((r:any)=>r.campus===student.campusId)),summary:publicBillingSummary(summary),charges:staffBillingChargeRows(summary),payments:payments.map((p:any)=>({
  id:p.id,chargeId:p.charge_id,provider:p.provider,amountCents:p.amount_cents,status:p.status,source:p.source,
  refundedCents:p.refunded_cents,disputedCents:p.disputed_cents,voided:!!p.voided,reversalReason:p.reversal_reason||null,reversedAt:p.reversed_at||null,
  reference:p.source==='Stripe'?p.external_ref:String(p.external_ref||'').slice(-10),created:p.created,verifiedAt:p.verified_at})),
 stripe:{ready:config.ready,enabled:config.enabled,testMode:config.testMode},canApprove:isManager(access.role),canReverse:isManager(access.role)});
}
export async function POST(req:Request){
 const access=await getWorkspaceAccess();if(!access)return reply({error:'Sign-in required'},401);
 if(!PAYMENT_ROLES.includes(access.role as any))return reply({error:'Student billing requires authorized staff'},403);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 if(Number(req.headers.get('Content-Length')||0)>10000)return reply({error:'Request too large'},413);
 let data:any;try{data=await req.json();}catch{return reply({error:'Invalid billing request'},400);}
 const action=String(data.action||''),studentId=data.studentId;
 if(!idOk(studentId))return reply({error:'Select a valid student'},400);
 const db=database(),student=await studentFor(db,access,studentId);
 if(!student)return reply({error:'Student unavailable or outside your campus'},403);
 const manager=isManager(access.role),now=new Date().toISOString(),actor=access.user.email,scope=access.scope;
 if(action==='create-charge'){
  if(!manager)return reply({error:'Only school management can create tuition charges'},403);
  const problem=chargeIssue(data);if(problem)return reply({error:problem},400);
  const id=crypto.randomUUID(),funding=String(data.fundingType||student.fundingType||'').slice(0,80);
  await db.prepare("INSERT INTO billing_charges(id,owner,campus,student,amount_cents,description,category,due_date,funding_type,status,created,created_by) VALUES (?,?,?,?,?,?,?,?,?,'Open',?,?)")
   .bind(id,scope,student.campusId,student.id,data.amountCents,data.description.trim(),data.category,data.dueDate||now.slice(0,10),funding,now,actor).run();
  await audit(db,scope,student.id,'Tuition charge created',actor,{chargeId:id,amountCents:data.amountCents,category:data.category});
  return reply({created:true,id});
 }
 const chargeId=data.chargeId;
 if(!idOk(chargeId))return reply({error:'Select a charge'},400);
 const charges:any=await db.prepare(billingChargeSelect+' WHERE c.owner=? AND c.student=? AND c.campus=? AND c.status=?').bind(scope,student.id,student.campusId,'Open').all();
 const payments:any=await db.prepare('SELECT p.*,CASE WHEN v.id IS NOT NULL THEN 1 ELSE 0 END AS voided FROM billing_payments p LEFT JOIN billing_payment_reversals v ON v.payment_id=p.id AND v.owner=p.owner WHERE p.owner=? AND p.student=? AND p.campus=?').bind(scope,student.id,student.campusId).all();
 const summary=calculateStudentLedger(charges.results||[],payments.results||[]);
 const charge=summary.charges.find((c:any)=>c.id===chargeId);
 if(!charge)return reply({error:'Open charge not found for this student'},404);

 if(action==='revoke-historical-settlement'){
  if(!manager)return reply({error:'Only campus management can correct historical settlements'},403);
  if(data.confirm!=='REVOKE HISTORICAL SETTLEMENT'||typeof data.reason!=='string'||data.reason.trim().length<15||data.reason.length>400)return reply({error:'Explicit confirmation and a correction reason are required'},400);
  const result:any=await db.prepare("UPDATE billing_historical_settlements SET revoked_at=?,revoked_by=?,revocation_reason=? WHERE charge_id=? AND owner=? AND campus=? AND student=? AND revoked_at IS NULL").bind(now,actor,data.reason.trim(),chargeId,scope,student.campusId,student.id).run();
  if(!changes(result))return reply({error:'No active historical settlement'},409);
  await audit(db,scope,student.id,'Historical tuition settlement revoked',actor,{chargeId,reason:data.reason.trim(),externalRefundIssued:false});
  return reply({updated:true,notice:'Historical settlement revoked. Verified receipts are unchanged.'});
 }
 if(action==='reverse-manual'){
  if(!manager)return reply({error:'Only an authorized campus manager or school leader may reverse a confirmed manual ledger entry'},403);
  if(data.confirm!=='REVERSE INCORRECT MANUAL PAYMENT')return reply({error:'Explicit accounting correction confirmation required'},400);
  const paymentId=String(data.paymentId||'');
  if(!idOk(paymentId))return reply({error:'Select a payment receipt'},400);
  const payment:any=payments.results.find((p:any)=>p.id===paymentId&&p.charge_id===chargeId);
  const problem=manualReversalIssue(payment,data.reason);
  if(problem)return reply({error:problem},409);
  const reason=String(data.reason).trim();
  const result:any=await db.prepare("INSERT OR IGNORE INTO billing_payment_reversals(id,owner,campus,student,payment_id,charge_id,reason,reversed_by,reversed_at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM billing_payments WHERE id=? AND owner=? AND source='Manual' AND status='Confirmed')")
    .bind(crypto.randomUUID(),scope,student.campusId,student.id,paymentId,chargeId,reason,actor,now,paymentId,scope).run();
  if(!changes(result))return reply({error:'Payment already reversed or no longer eligible. Refresh the ledger.'},409);
  await audit(db,scope,student.id,'Incorrect manual payment reversed',actor,{paymentId,chargeId,amountCents:payment.amount_cents,reason,externalRefundIssued:false});
  return reply({updated:true,status:'Reversed',notice:'Incorrect manual payment credit reversed. Original receipt is retained for audit. No external refund was issued.'});
 }
 if(action==='void-charge'){
  if(!manager)return reply({error:'Only an authorized campus manager or school leader may void an incorrect tuition charge'},403);
  if(data.confirm!=='VOID INCORRECT CHARGE')return reply({error:'Explicit charge-void confirmation required'},400);
  const stripe:any=await db.prepare('SELECT COUNT(*) AS n FROM billing_stripe_sessions WHERE owner=? AND charge_id=?').bind(scope,chargeId).first();
  const problem=chargeVoidIssue(charge,payments.results.filter((p:any)=>p.charge_id===chargeId),Number(stripe?.n||0),data.reason);
  if(problem)return reply({error:problem},409);
  const reason=String(data.reason).trim();
  const update:any=await db.prepare("UPDATE billing_charges SET status='Voided' WHERE id=? AND owner=? AND campus=? AND student=? AND status='Open'")
    .bind(chargeId,scope,student.campusId,student.id).run();
  if(!changes(update))return reply({error:'Charge already changed; refresh ledger'},409);
  await db.prepare('INSERT INTO billing_charge_voids(id,owner,campus,student,charge_id,reason,voided_by,voided_at) VALUES(?,?,?,?,?,?,?,?)')
   .bind(crypto.randomUUID(),scope,student.campusId,student.id,chargeId,reason,actor,now).run();
  await audit(db,scope,student.id,'Incorrect tuition charge voided',actor,{chargeId,amountCents:charge.amount_cents,reason});
  return reply({updated:true,status:'Voided',notice:'Incorrect charge voided. It no longer contributes to tuition due, and its audit history is preserved.'});
 }
 if(action==='record-manual'){
  const issue=manualPaymentIssue(data,charge.outstanding_cents);
  if(issue)return reply({error:issue},400);
  const id=crypto.randomUUID();
  await db.prepare("INSERT INTO billing_payments(id,owner,campus,student,charge_id,provider,source,amount_cents,status,external_ref,notes,created,created_by) VALUES(?,?,?,?,?,?,?,?,'Pending',?,?,?,?)")
   .bind(id,scope,student.campusId,student.id,charge.id,data.provider,'Manual',data.amountCents,data.reference.trim(),String(data.note||''),now,actor).run();
  await audit(db,scope,student.id,'Manual remittance awaiting verification',actor,{paymentId:id,chargeId,method:data.provider,amountCents:data.amountCents});
  return reply({recorded:true,id,status:'Pending',notice:'Balance unchanged until management verifies the actual funds.'});
 }
 if(action==='verify-manual'||action==='reject-manual'){
  if(!manager)return reply({error:'Only campus management may verify a payment'},403);
  const paymentId=String(data.paymentId||'');
  if(!idOk(paymentId))return reply({error:'Select a payment'},400);
  const p:any=await db.prepare("SELECT * FROM billing_payments WHERE id=? AND owner=? AND student=? AND campus=? AND charge_id=? AND source='Manual'")
   .bind(paymentId,scope,student.id,student.campusId,charge.id).first();
  if(!p||p.status!=='Pending')return reply({error:'Pending payment not found'},409);
  if(p.created_by===actor&&action==='verify-manual')return reply({error:'A second authorized manager must confirm the funds; the original recorder cannot self-approve'},403);
  if(action==='verify-manual'&&p.amount_cents>Math.max(0,charge.amount_cents-charge.receipt_paid_cents))return reply({error:'The remaining balance changed. Review overpayment before posting funds.'},409);
  const next=action==='verify-manual'?'Confirmed':'Rejected';
  const update:any=await db.prepare("UPDATE billing_payments SET status=?,verified_by=?,verified_at=? WHERE id=? AND owner=? AND status='Pending'")
   .bind(next,actor,now,p.id,scope).run();
  if(!changes(update))return reply({error:'Payment status already updated; reload'},409);
  await audit(db,scope,student.id,'Manual remittance '+next.toLowerCase(),actor,{paymentId:p.id,chargeId,amountCents:p.amount_cents,method:p.provider});
  return reply({updated:true,status:next});
 }
 if(action==='stripe-checkout'){
  if(!manager)return reply({error:'School management must initiate staff checkout sessions'},403);
  const config=stripeConfig();if(!config.ready)return reply({error:'Stripe is not connected. Add owner-approved Stripe secret and verified webhook signing secret in Cloudflare, then enable STRIPE_PAYMENTS_ENABLED.'},503);
  if(!charge.outstanding_cents)return reply({error:'This charge is already paid'},409);
  if(charge.pending_cents>0)return reply({error:'A manual remittance is awaiting verification. Resolve it before launching an online charge to avoid duplicate payment.'},409);
  try{
   const session=await createStripeCheckout({secret:config.secret,amountCents:charge.outstanding_cents,campusId:student.campusId,studentId:student.id,chargeId,description:charge.description,origin:new URL(req.url).origin,idempotencyKey:'academy-'+chargeId+'-'+charge.outstanding_cents});
   await db.prepare("INSERT OR IGNORE INTO billing_stripe_sessions(id,owner,campus,student,charge_id,amount_cents,status,created,expires_at) VALUES(?,?,?,?,?,?,'Open',?,?)")
    .bind(session.id,scope,student.campusId,student.id,chargeId,charge.outstanding_cents,now,session.expiresAt).run();
   await audit(db,scope,student.id,'Stripe Checkout initiated',actor,{chargeId,sessionId:session.id,amountCents:charge.outstanding_cents});
   return reply({checkoutUrl:session.url,testMode:config.testMode,notice:'Payment is not credited until the signed Stripe webhook confirms it.'});
  }catch{return reply({error:'Stripe checkout unavailable; no payment has been credited.'},503);}
 }
 return reply({error:'Unsupported billing action'},400);
}

