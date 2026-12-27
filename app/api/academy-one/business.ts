import {growthSummary} from '../../../lib/catalyst';
import {billingChargeSelect,calculateStudentLedger,dollar} from '../../../lib/student-payments';
import {permittedWork} from '../../../lib/academy-enterprise';
import type {RecordData as R} from '../../../lib/training';

export async function campusReport(ctx:any,rows:R[],day:string){
 const {campus,db,access}=ctx;
 const scoped=rows.filter(x=>x.campusId===campus.id&&(x.kind!=='enterprise-work'||permittedWork(access.role,x,access.employeeId)));
 const {leads,converted,due}=growthSummary(scoped,campus.id,day);
 const students=new Set(scoped.filter(x=>x.kind==='students').map(x=>x.id));
 const charges=await db.prepare(billingChargeSelect+' WHERE c.owner=? AND c.campus=?').bind(access.scope,campus.id).all();
 const payments=await db.prepare(`SELECT p.id,p.student,p.campus,p.charge_id,p.amount_cents,p.refunded_cents,p.disputed_cents,p.status,
  CASE WHEN v.id IS NULL THEN 0 ELSE 1 END AS voided FROM billing_payments p
  LEFT JOIN billing_payment_reversals v ON v.owner=p.owner AND v.payment_id=p.id
  WHERE p.owner=? AND p.campus=?`).bind(access.scope,campus.id).all();
 const owners=new Map(charges.results.map((c:any)=>[c.id,c.student]));
 const receipts=payments.results.filter((p:any)=>students.has(p.student)&&owners.get(p.charge_id)===p.student);
 const ledger=calculateStudentLedger(charges.results.filter((c:any)=>students.has(c.student)),receipts);
 const total=(key:'receipt_paid_cents'|'historical_credit_cents')=>dollar(ledger.charges.reduce((n:number,c:any)=>n+c[key],0));
 const excess=ledger.charges.reduce((n:number,x:any)=>n+Math.max(0,x.paid_cents-x.amount_cents),0);
 const tasks=scoped.filter(x=>x.kind==='tasks'&&x.status!=='Cancelled');
 const invoiced=scoped.filter(x=>x.kind==='funding-invoices'&&x.status==='Issued — manually confirmed');
 const funding=invoiced.reduce((n,x)=>n+Math.round(Number(x.amount)*100),0);
 return [
  'Campus records through '+day+'. '+converted+' of '+leads+' inquiries converted'+(leads?' ('+Math.round(converted*100/leads)+'%)':'')+'. '+due+' growth items due.',
  'Ledger for current campus profiles · Net confirmed receipts '+total('receipt_paid_cents')+' · historical credit '+total('historical_credit_cents')+' · outstanding '+dollar(ledger.outstanding_cents)+'.',
  ...(excess?[dollar(excess)+' above charge amounts requires reconciliation. Check linked receipts before any adjustment.']:[]),
  'Issued sponsor invoice face value '+dollar(funding)+'. Verify payer attribution separately. Receipts and invoices do not establish recognized revenue.',
  tasks.filter(t=>['Complete','Completed'].includes(t.status)).length+' of '+tasks.length+' noncancelled tasks completed. '+tasks.filter(t=>!['Complete','Completed'].includes(t.status)&&t.due&&t.due<day).length+' overdue.'
 ].join(' ');
}
