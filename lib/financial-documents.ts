import {calculateStudentLedger,staffBillingChargeRows} from './student-payments.ts';
export function accountDocuments(charges:any[],payments:any[]){
 const ledger=calculateStudentLedger(charges,payments);
 const receipts=payments.filter(p=>p.status==='Confirmed'&&!p.voided&&!p.refunded_cents&&!p.disputed_cents&&Number.isSafeInteger(p.amount_cents)&&p.amount_cents>0&&ledger.charges.some(c=>c.id===p.charge_id&&c.student===p.student&&c.campus===p.campus))
 .map(p=>({id:p.id,charge:p.charge_id,date:(p.received_at||p.verified_at||p.created).slice(0,10),amount:p.amount_cents}));
 return {charges:staffBillingChargeRows(ledger),receipts};
}
export const usd=(n:number)=>'USD '+(n/100).toFixed(2);
export function items(account:any){
 const rows=account.charges.map((c:any)=>({
  title:'Invoice',id:c.id,date:c.dueDate,amount:c.amountCents,balance:c.outstandingCents,
  lines:[c.description,'Due '+(c.dueDate||'unspecified')+' | '+c.label,'Charge '+usd(c.amountCents),'Payments '+usd(c.receiptPaidCents),'Historical credit '+usd(c.historicalCreditCents),'Outstanding '+usd(c.outstandingCents)]
 }));
 return [...rows,...account.receipts.map((p:any)=>({title:'Receipt',id:p.id,date:p.date,amount:p.amount,lines:['Applied to charge '+p.charge,'Confirmed '+p.date,'Amount received '+usd(p.amount)]}))];
}
export async function financialPDF(name:string,title:string,lines:string[]){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 const newPage=()=>{
  const page=doc.addPage([612,792]);
  page.drawRectangle({x:0,y:710,width:612,height:82,color:rgb(.01,.24,.41)});
  page.drawText('Lone Star Truck Driving Academy',{x:40,y:746,size:20,color:rgb(1,1,1),font});
  page.drawText(title,{x:40,y:672,size:18,font});
  return page;
 };
 let page=newPage(),y=640;
 for(const value of ['Student: '+name,...lines]){
  for(const text of String(value).replace(/[\r\n\t]/g,' ').match(/.{1,48}/gu)||[' ']){
   if(y<45){page=newPage();y=640}
   if(text)page.drawText(text,{x:40,y,size:11,font});
   y-=17;
  }
 }
 return doc.save();
}
