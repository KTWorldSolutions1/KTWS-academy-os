/** Tuition ledger math. Dollar values are stored as integer USD cents.
 * This module never collects cardholder or bank credentials.
 */
export const BILLING_PROVIDERS=[
 'Stripe','Cash','Check','Money order','Bank transfer / ACH','Zelle',
 'Cash App','PayPal','WIOA','WRLP','Vocational Rehabilitation',
 'Employer sponsor','Scholarship / grant','Other verified source'
] as const;
export const CHARGE_TYPES=['Tuition','Enrollment fee','Endorsements','Refresher training','Other approved school charge'] as const;
export const APPROVAL_ROLES=['Owner','Regional admin','Campus manager'] as const;
export const PAYMENT_ROLES=[...APPROVAL_ROLES,'Enrollment specialist','Admin assistant'] as const;
export function moneyCents(value:any){return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=10_000_000;}
export function dollar(value:number){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value/100);}
export function providerValid(value:any){return BILLING_PROVIDERS.includes(value);}
export type LedgerCharge={id:string;student:string;campus:string;amount_cents:number;description:string;category:string;due_date:string;status:string;funding_type?:string;external_invoice?:string;historical_settled_cents?:number;};
export type LedgerPayment={id:string;student:string;campus:string;charge_id:string;provider:string;amount_cents:number;refunded_cents:number;disputed_cents:number;status:string;external_ref?:string;source:string;created:string;verified_at?:string;voided?:boolean;};
export const billingChargeSelect = "SELECT c.*,COALESCE(s.amount_cents,0) AS historical_settled_cents FROM billing_charges c LEFT JOIN billing_historical_settlements s ON s.charge_id=c.id AND s.owner=c.owner AND s.campus=c.campus AND s.student=c.student AND s.revoked_at IS NULL";
export function creditedPayment(p:LedgerPayment){
 if(p.status!=='Confirmed'||Boolean(p.voided))return 0;
 const amount=Number(p.amount_cents)||0;
 return Math.max(0,amount-Math.min(amount,Math.max(0,Number(p.refunded_cents)||0)+Math.max(0,Number(p.disputed_cents)||0)));
}
export function calculateStudentLedger(charges:LedgerCharge[],payments:LedgerPayment[]){
 const active=charges.filter(c=>c.status==='Open');
 const entries=active.map(c=>{
  const linked=payments.filter(p=>p.charge_id===c.id);
  const receipts=linked.reduce((n,p)=>n+creditedPayment(p),0);
  // Historical settlement is not a receipt. Confirming existing receipts replaces
  // its credit; a subsequent reversal or refund must reopen the corresponding balance.
  const originalConfirmed=linked.filter(p=>p.status==='Confirmed').reduce((n,p)=>n+p.amount_cents,0);
  const historical=Math.max(0,Math.min(c.amount_cents,c.historical_settled_cents||0)-originalConfirmed);
  const paid=receipts+historical,outstanding=Math.max(0,c.amount_cents-paid);
  const pending=linked.filter(p=>p.status==='Pending').reduce((n,p)=>n+p.amount_cents,0);
  return {...c,receipt_paid_cents:receipts,historical_credit_cents:historical,paid_cents:paid,outstanding_cents:outstanding,pending_cents:pending,
   label:outstanding===0?'Paid':paid>0?'Partial payment':pending>0?'Awaiting verification':'Unpaid'};
 });
 const total=entries.reduce((n,c)=>n+c.amount_cents,0),paid=entries.reduce((n,c)=>n+c.paid_cents,0);
 return {charges:entries,total_cents:total,paid_cents:paid,outstanding_cents:entries.reduce((n,c)=>n+c.outstanding_cents,0),
  pending_cents:entries.reduce((n,c)=>n+c.pending_cents,0)};
}
/** Read-only roster totals, restricted to the student's current campus. */
export function studentBalance(student:{id:string;campusId:string},charges:LedgerCharge[],payments:LedgerPayment[]){
 const own=(r:{student:string;campus:string})=>r.student===student.id&&r.campus===student.campusId;
 const ledger=calculateStudentLedger(charges.filter(own),payments.filter(own));
 return {studentId:student.id,campusId:student.campusId,chargeCount:ledger.charges.length,
  totalCents:ledger.total_cents,tuitionCents:ledger.charges.filter(c=>c.category==='Tuition').reduce((n,c)=>n+c.amount_cents,0),
  receiptCents:ledger.charges.reduce((n,c)=>n+c.receipt_paid_cents,0),
  historicalCents:ledger.charges.reduce((n,c)=>n+c.historical_credit_cents,0),
  outstandingCents:ledger.outstanding_cents,pendingCents:ledger.pending_cents};
}
export function chargeIssue(body:any){
 if(!moneyCents(body.amountCents)||body.amountCents<100)return 'Charge amount must be between $1.00 and $100,000.00.';
 if(!CHARGE_TYPES.includes(body.category))return 'Select a supported school charge type.';
 if(typeof body.description!=='string'||body.description.trim().length<4||body.description.length>200)return 'Describe the service being billed.';
 if(body.dueDate&&!/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate))return 'Use a valid YYYY-MM-DD due date.';
 return null;
}
export function manualPaymentIssue(body:any,remaining:number){
 if(!providerValid(body.provider)||body.provider==='Stripe')return 'Stripe payments must be verified by a signed provider event.';
 if(!moneyCents(body.amountCents)||body.amountCents<1||body.amountCents>remaining)return 'Amount must be positive and cannot exceed the outstanding charge balance.';
 if(typeof body.reference!=='string'||body.reference.trim().length<4||body.reference.length>140)return 'Enter a meaningful bank, receipt, check or agency remittance reference.';
 if(typeof body.note!=='string'||body.note.length>500)return 'Payment notes cannot exceed 500 characters.';
 return null;
}
export function staffBillingChargeRows(summary:ReturnType<typeof calculateStudentLedger>){
 return summary.charges.map(c=>({id:c.id,description:c.description,category:c.category,
  amountCents:c.amount_cents,paidCents:c.paid_cents,outstandingCents:c.outstanding_cents,
  label:c.label,historicalSettledCents:c.historical_settled_cents||0,historicalCreditCents:c.historical_credit_cents,receiptPaidCents:c.receipt_paid_cents,dueDate:c.due_date,fundingType:c.funding_type||null}));
}
export function publicBillingSummary(summary:ReturnType<typeof calculateStudentLedger>){
 return {totalCents:summary.total_cents,paidCents:summary.paid_cents,outstandingCents:summary.outstanding_cents,
  charges:summary.charges.map(c=>({id:c.id,description:c.description,category:c.category,dueDate:c.due_date,
   amountCents:c.amount_cents,paidCents:c.paid_cents,outstandingCents:c.outstanding_cents,label:c.label+(c.historical_credit_cents>0?' — school-attested settlement':''),paymentPending:c.pending_cents>0})),
  notice:'Balance based on school-posted payments, documented historical settlements and verified processor events. A historical settlement is not a processor-verified receipt. Manual remittances may require staff review. This page does not display card numbers or banking details.'};
}

/** An administrative reversal only changes school-ledger credit. It is not a refund. */
export function manualReversalIssue(payment:any,reason:any){
 if(!payment||payment.source!=='Manual'||payment.status!=='Confirmed')
  return 'Only confirmed manual remittances can be corrected here. Stripe refunds must happen through Stripe.';
 if(payment.voided===true)return 'This manual payment was already reversed.';
 if((payment.refunded_cents||0)!==0||(payment.disputed_cents||0)!==0)
  return 'Payment already has adjustments; finance must reconcile it.';
 if(typeof reason!=='string'||reason.trim().length<15||reason.trim().length>400)
  return 'Provide a reason of 15–400 characters explaining why this is an incorrect manual payment.';
 return null;
}
export function chargeVoidIssue(charge:any,payments:any[],stripeSessions:number,reason:any){
 if(!charge||charge.status!=='Open')return 'Only open charges can be voided.';
 if(charge.historical_settled_cents>0)return 'Revoke the historical settlement before voiding this charge.';
 if(payments.some(p=>p.status==='Pending'||creditedPayment(p)>0))
  return 'Resolve pending or credited payments before voiding a charge.';
 if(stripeSessions>0)return 'Charge has a Stripe checkout session. Reconcile with Stripe before voiding.';
 if(typeof reason!=='string'||reason.trim().length<15||reason.trim().length>400)
  return 'Provide a reason of 15–400 characters explaining why the charge is incorrect.';
 return null;
}

