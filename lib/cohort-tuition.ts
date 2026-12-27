import {calculateStudentLedger,type LedgerCharge,type LedgerPayment} from './student-payments.ts';
import {fundingEvidence} from './sponsor-funding.ts';
import type {RecordData as R} from './training.ts';

// Sum net receipts independently of legacy balance settlements. Never use a profile
// amount or a class price to manufacture a posted tuition charge.
export function tuitionAccount(s:R,charges:LedgerCharge[],payments:LedgerPayment[],awards:R[],day:string){
 const own=(r:{student:string;campus:string})=>r.student===s.id&&r.campus===s.campusId;
 const ledger=calculateStudentLedger(charges.filter(c=>own(c)&&c.category==='Tuition'),payments.filter(own));
 let confirmed=0,pending=0,review=0;
 for(const a of awards){
  if(a.kind!=='sponsorships'||a.campusId!==s.campusId||a.studentId!==s.id)continue;
  const cents=Math.round(Number(a.authorizedAmount)*100);
  if(!Number.isSafeInteger(cents)||cents<0){review++;continue}
  const evidence=fundingEvidence(a,s,day);
  if(evidence.verified&&a.approvalDate<=day)confirmed+=cents;
  else if(a.status==='Awaiting authorization'&&evidence.status!=='Expired')pending+=cents;
  else if(a.status==='Authorized'&&evidence.status!=='Expired')review++;
 }
 return {student:s.id,campus:s.campusId,assessed:ledger.total_cents,outstanding:ledger.outstanding_cents,
  received:ledger.charges.reduce((n,c)=>n+c.receipt_paid_cents,0),
  historical:ledger.charges.reduce((n,c)=>n+c.historical_credit_cents,0),
  missing:ledger.charges.length?0:1,confirmed,pending,review};
}
export type Account=ReturnType<typeof tuitionAccount>;
export function tuitionTotals(roster:R[],accounts:Account[]){
 const byId=new Map(accounts.map(a=>[a.student,a]));
 const total={assessed:0,received:0,outstanding:0,historical:0,confirmed:0,pending:0,review:0,missing:0};
 for(const s of new Map(roster.map(x=>[x.id,x])).values()){
  const a=byId.get(s.id);
  if(!a||a.campus!==s.campusId)return null;
  for(const key of Object.keys(total) as (keyof typeof total)[])total[key]+=a[key];
 }
 return total;
}
