import type {RecordData as R} from './training.ts';
import {creditedPayment,APPROVAL_ROLES} from './student-payments.ts';
import {validCalendarDay} from './group-plan.ts';

export const allocationType='Sponsor allocation';
export function activeReviews(rows:R[]){
 return rows.filter(x=>x.kind==='enterprise-work'&&x.section==='finance'&&x.workType===allocationType&&x.status!=='Cancelled');
}
export function reviewReason(payment:any,allocated:number){
 if(!payment||payment.voided||payment.status!=='Confirmed')return 'Receipt unavailable or reversed';
 if(payment.disputed_cents>0)return 'Receipt disputed';
 if(allocated>creditedPayment(payment))return 'Allocations exceed remaining receipt credit';
 return '';
}
export function sponsorDecision(r:R,old:R|undefined,rows:R[],payment:any,role:string,actor:string,now:string){
 const fail=(error:string)=>({error});
 if(!APPROVAL_ROLES.includes(role as any)||r.section!=='finance')return fail('Manager access required.');
 const invoice=rows.find(x=>x.kind==='funding-invoices'&&x.id===r.invoiceId&&x.campusId===r.campusId&&x.studentId===r.linkedId);
 if(!invoice?.ledgerChargeId||invoice.status!=='Issued — manually confirmed')return fail('Choose an issued invoice linked to this student and campus charge.');
 if(!r.paymentId||typeof r.paymentId!=='string'||!validCalendarDay(r.due)||!Number.isSafeInteger(r.cents)||r.cents<1)return fail('Enter a review deadline and positive amount in cents.');
 const note=typeof r.reviewNote==='string'?r.reviewNote.trim():'';
 if(!note||note.length>500)return fail('Document the remittance reference or decision in up to 500 characters.');
 if(old){
  if(['invoiceId','paymentId','linkedId','cents','due','campusId','workType'].some(k=>r[k]!==old[k]))return fail('Review links and amount are fixed.');
  if(old.status==='Complete'){
   if(r.status!=='Open')return fail('Open a dispute to revisit an allocation.');
  }else if(!['In review','Open'].includes(old.status)||!['Complete','Cancelled'].includes(r.status)||actor===old.updatedBy||(actor===old.createdBy&&r.status==='Complete'))return fail('A different manager must approve or release the allocation.');
 }else if(r.status!=='In review')return fail('Submit the allocation for independent review first.');
 const others=activeReviews(rows).filter(x=>x.id!==r.id);
 if(['In review','Complete'].includes(r.status)){
  if(!payment||payment.id!==r.paymentId||payment.campus!==r.campusId||payment.student!==r.linkedId||payment.charge_id!==invoice.ledgerChargeId||payment.chargeStatus!=='Open')return fail('Receipt must match the open invoice charge.');
  const match=others.filter(x=>x.paymentId===r.paymentId);
  if(match.some(x=>x.invoiceId===invoice.id))return fail('This receipt already has an allocation on this invoice.');
  const problem=reviewReason(payment,match.reduce((n,x)=>n+x.cents,r.cents));
  if(problem)return fail(problem);
  if(others.filter(x=>x.invoiceId===invoice.id).reduce((n,x)=>n+x.cents,r.cents)>Math.round(Number(invoice.amount)*100))return fail('Allocation exceeds invoice face value.');
 }
 const history=[...(old?.history||[]),{status:r.status,note,actor,at:now}];
 return {value:{invoiceId:invoice.id,paymentId:r.paymentId,cents:r.cents,history,name:'Sponsor review · '+invoice.invoiceNumber,details:note,amount:r.cents/100,assignedTo:''}};
}
