import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {BILLING_PROVIDERS,CHARGE_TYPES,calculateStudentLedger,chargeIssue,manualPaymentIssue,publicBillingSummary,staffBillingChargeRows,creditedPayment} from '../lib/student-payments.ts';
import {verifyStripeSignature,stripePaymentIntent} from '../lib/stripe-billing.ts';
import {OPERATOR_STEPS,applyOperatorExample} from '../lib/operator-demo.ts';
import {megaCampusDemoRecords} from '../lib/mega-demo-data.ts';
const enc=new TextEncoder();
assert.ok(BILLING_PROVIDERS.includes('WIOA')&&BILLING_PROVIDERS.includes('WRLP')&&BILLING_PROVIDERS.includes('Cash'));
assert.ok(BILLING_PROVIDERS.includes('Stripe')&&BILLING_PROVIDERS.includes('Cash App'));
assert.ok(CHARGE_TYPES.includes('Tuition'));
assert.match(chargeIssue({amountCents:0,category:'Tuition',description:'Tuition payment'}),/amount/i);
assert.equal(chargeIssue({amountCents:300000,category:'Tuition',description:'Class A tuition',dueDate:'2026-11-16'}),null);
assert.match(manualPaymentIssue({amountCents:230000,provider:'Cash',reference:'Paid receipt 11 06',note:''},220000),/cannot exceed/i);
assert.match(manualPaymentIssue({amountCents:20000,provider:'Stripe',reference:'signed',note:''},220000),/Stripe/i);
assert.equal(manualPaymentIssue({amountCents:75000,provider:'Cash',reference:'RCPT-0001',note:''},300000),null);
const charge={id:'c1',student:'s',campus:'gre',amount_cents:300000,description:'Class A tuition',category:'Tuition',due_date:'2026-11-16',status:'Open'};
const receipt={id:'p1',student:'s',campus:'gre',charge_id:'c1',provider:'Cash',source:'Manual',amount_cents:75000,refunded_cents:0,disputed_cents:0,status:'Pending',created:'2026-11-07'};
let ledger=calculateStudentLedger([charge],[receipt]);
assert.equal(ledger.paid_cents,0);assert.equal(ledger.pending_cents,75000);assert.equal(ledger.outstanding_cents,300000);
ledger=calculateStudentLedger([charge],[{...receipt,status:'Confirmed'}]);
assert.equal(ledger.paid_cents,75000);assert.equal(ledger.outstanding_cents,225000);
ledger=calculateStudentLedger([charge],[{...receipt,status:'Confirmed'},{...receipt,id:'p2',provider:'Stripe',amount_cents:225000,status:'Confirmed'}]);
assert.equal(ledger.paid_cents,300000);assert.equal(ledger.outstanding_cents,0);
ledger=calculateStudentLedger([charge],[{...receipt,status:'Confirmed'},{...receipt,id:'p2',provider:'Stripe',amount_cents:225000,refunded_cents:25000,status:'Confirmed'}]);
assert.equal(ledger.paid_cents,275000);assert.equal(ledger.outstanding_cents,25000);
assert.deepEqual(Object.keys(publicBillingSummary(ledger)).sort(),['charges','notice','outstandingCents','paidCents','totalCents'].sort());
const staffRows=staffBillingChargeRows(ledger);
assert.equal(staffRows.length,1);
assert.equal(staffRows[0].amountCents,300000);
assert.equal(staffRows[0].paidCents,275000);
assert.equal(staffRows[0].outstandingCents,25000);
assert.equal(staffRows[0].description,'Class A tuition');
assert.equal(staffRows[0].dueDate,'2026-11-16');
assert.ok(!('amount_cents' in staffRows[0]),'Staff charge results must use camelCase response fields');

assert.equal(stripePaymentIntent({id:'pi_12345'}),'pi_12345');
assert.equal(stripePaymentIntent(null),'');
const subtle=globalThis.crypto?.subtle||webcrypto.subtle;
const secret='whsec_test-secret',signed=JSON.stringify({id:'evt_12345',type:'checkout.session.completed'}),now=Math.floor(Date.now()/1000);
const key=await subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
const signature=[...new Uint8Array(await subtle.sign('HMAC',key,enc.encode(now+'.'+signed)))].map(x=>x.toString(16).padStart(2,'0')).join('');
assert.equal(await verifyStripeSignature(signed,'t='+now+',v1='+signature,secret,now),true);
assert.equal(await verifyStripeSignature(signed+'\n','t='+now+',v1='+signature,secret,now),false);
assert.equal(await verifyStripeSignature(signed,'t='+(now-500)+',v1='+signature,secret,now),false);
assert.equal(await verifyStripeSignature(signed,'t='+now+',v1='+'0'.repeat(64),secret,now),false);
assert.ok(OPERATOR_STEPS.length>=35,'Full owner demo must include advanced payment workflow');
for(const id of ['tuition-charge','remittance','reconcile','stripe','student-balance'])assert.ok(OPERATOR_STEPS.some(step=>step.id===id),'Missing live tour chapter '+id);
const sample=megaCampusDemoRecords(),student=sample.find(x=>x.kind==='students');
assert.ok(student);const records=[...sample];
const steps=['tuition-charge','payment-remit','payment-verify','stripe-sim'];
for(const action of steps){
 const x=applyOperatorExample(action,records);assert.equal(x.updates.length,1,action);
 records.splice(records.findIndex(r=>r.id===x.updates[0].id),1,x.updates[0]);
}
const finalStudent=records.find(x=>x.id===student.id);
assert.equal(finalStudent.demoBilling.charges.length,1);
const result=calculateStudentLedger(finalStudent.demoBilling.charges,finalStudent.demoBilling.payments);
assert.equal(result.paid_cents,300000);
assert.equal(result.outstanding_cents,0);
assert.ok(finalStudent.demoBilling.payments.every(x=>x.source==='Demo'));
console.log('School tuition ledger, manual two-stage reconciliation, Stripe signatures and owner payment tour passed.');

{
 const {tuitionAccount,tuitionTotals}=await import('../lib/cohort-tuition.ts');
 const {classRoster,activeClassRoster,classSeats}=await import('../lib/admissions.ts');
 const day='2026-12-27',c={kind:'classes',id:'nov',capacity:11,campusId:'g',tuition:''};
 const students=Array.from({length:11},(_,i)=>({id:'p'+i,kind:'students',classId:c.id,campusId:'g',status:i===0?'Graduated':'Road',documents:[{key:'ref',category:'Funding authorization',verified:true}]}));
 const rows=[c,...students,...['Withdrawn','Enrollment pending'].map(status=>({...students[0],id:status,status})),{...students[0],campusId:'other',id:'wrong'}, {kind:'management-decisions',field:'School graduation',campusId:'g',target:'p1',next:'Graduated'}];
 const roster=classRoster(rows,c.id);
 assert.equal(roster.length,11);assert.equal(activeClassRoster(rows,c).length,9);assert.equal(classSeats(rows,c),0);
 const charges=students.map(s=>({category:'Tuition',amount_cents:300000,student:s.id,id:'charge'+s.id,campus:'g',status:'Open',historical_settled_cents:300000}));
 const accounts=students.map(s=>tuitionAccount(s,charges,[],[],day));
 assert.deepEqual(tuitionTotals(roster,accounts),{assessed:3300000,received:0,outstanding:0,historical:3300000,confirmed:0,pending:0,review:0,missing:0});
 const base={...charges[0],historical_settled_cents:0};
 const receipt={student:'p0',campus:'g',charge_id:base.id,status:'Confirmed',amount_cents:80000,refunded_cents:5000,disputed_cents:2500};
 const award={kind:'sponsorships',studentId:'p0',campusId:'g',authorizedAmount:250,approvalDate:day,status:'Authorized',authorizationNumber:'sample',authorizationDocumentKey:'ref'};
 const account=tuitionAccount(students[0],[base,{...base,status:'Voided'},{...base,category:'Enrollment fee'},{...base,campus:'other'}],[receipt,{...receipt,voided:true},{...receipt,campus:'other'},{...receipt,status:'Pending'}],[award,{...award,status:'Awaiting authorization'},{...award,status:'Denied'},{...award,expiresAt:'2025-01-01'}],day);
 assert.equal(account.received,72500);assert.equal(account.outstanding,227500);assert.equal(account.assessed,300000);
 assert.equal(account.confirmed,25000);assert.equal(account.pending,25000);
 assert.equal(tuitionTotals(roster,[account,...accounts.slice(1)]).outstanding,227500);
 assert.equal(tuitionTotals(roster,[]),null);
 assert.equal(tuitionAccount(students[0],[],[],[],day).missing,1);
 console.log('PASS eleven enrolled, graduated seat retention, tuition, adjustments, sponsor evidence and isolation');
}

{
 const {accountDocuments,items,financialPDF}=await import('../lib/financial-documents.ts');
 const c={id:'fee-a',student:'a',campus:'school',description:'Test fee',status:'Open',amount_cents:10100};
 const p={student:'a',campus:'school',charge_id:c.id,id:'payment-a',status:'Confirmed',amount_cents:4000,created:'2026-11-10'};
 for(const changes of [{status:'Pending'},{voided:1},{status:'Rejected'},{disputed_cents:1},{refunded_cents:1},{student:'b'},{campus:'other'}]){
  assert.equal(accountDocuments([c],[{...p,...changes}]).receipts.length,0);
 }
 const account=accountDocuments([c],[p]);
 assert.equal(items(account)[0].balance,6100);
 assert.equal(account.receipts.length,1);
 const pdf=await financialPDF('Example','Invoice',items(account)[0].lines);
 assert.equal(Buffer.from(pdf).subarray(0,5).toString(),'%PDF-');
}
