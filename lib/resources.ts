import type {RecordData as R} from './training.ts';
export const inventoryTypes=['Classroom equipment','Textbooks','Safety equipment','Office supplies','Fleet supplies','Other assets'];
export const stockActions=['Receive','Consume','Check out','Return','Retire'];
export function stockBalance(history:any[]=[]){
 const loans=new Map<string,number>();
 let available=0;
 for(const m of history){
  available+=['Receive','Return'].includes(m.action)?m.quantity:-m.quantity;
  if(['Check out','Return'].includes(m.action))loans.set(m.employee,(loans.get(m.employee)||0)+(m.action==='Return'?-1:1)*m.quantity);
 }
 return {available,loans};
}
export function inventoryProblem(item:R,old:R|undefined,rows:R[]){
 if(!inventoryTypes.includes(item.category)||typeof item.sku!=='string'||!/^[-A-Z0-9_]{1,40}$/.test(item.sku)||!Number.isSafeInteger(item.minimum)||item.minimum<0)return 'Choose a category, unique uppercase stock code and nonnegative reorder point.';
 if(old&&item.sku!==old.sku)return 'Stock codes cannot change.';
 if(rows.some(r=>r.kind==='enterprise-work'&&r.workType==='Inventory item'&&r.campusId===item.campusId&&r.id!==item.id&&r.sku===item.sku))return 'Stock code already registered at this campus.';
 if(item.vendor&&(typeof item.vendor!=='string'||item.vendor.length>150))return 'Enter a vendor up to 150 characters.';
 if(item.unitId&&!rows.some(r=>r.kind==='fleet'&&r.id===item.unitId&&r.campusId===item.campusId))return 'Select this campus’s vehicle.';
 const balance=stockBalance(old?.history),m=item.movement;
 if(item.status!=='Open')return 'Keep the stock ledger open. Retire units using a movement.';
 if(!m)return null;
 if(!stockActions.includes(m.action)||!Number.isSafeInteger(m.quantity)||m.quantity<=0||m.quantity>100000||typeof m.reference!=='string'||!m.reference.trim()||m.reference.length>160)return 'Choose a stock movement, whole positive quantity and receipt or issue reference.';
 if(m.action==='Return'&&m.quantity>(balance.loans.get(m.employee)||0))return 'Return exceeds this employee’s checkout.';
 if(m.action==='Check out'&&!rows.some(r=>r.kind==='staff'&&r.id===m.employee&&r.status==='Active'&&r.campusIds?.includes(item.campusId)))return 'Choose an active employee at this campus.';
 if(!['Receive','Return'].includes(m.action)&&m.quantity>balance.available)return 'Insufficient stock on hand.';
 return null;
}
export function inventoryFields(item:R,old:R|undefined,now:string,actor:string){
 const history=[...(old?.history||[])],m=item.movement;
 if(m)history.push({action:m.action,quantity:m.quantity,reference:m.reference,employee:['Check out','Return'].includes(m.action)?m.employee:'',at:now,actor});
 return {history,sku:item.sku,category:item.category,minimum:item.minimum,vendor:item.vendor||'',unitId:item.unitId||''};
}

export function stockReport(rows:R[],campus:string,category:string,attention:string){
 if(!campus)return [];
 const local=rows.filter(r=>r.kind==='enterprise-work'&&r.campusId===campus);
 const pending=new Set(local.filter(r=>r.workType==='Purchase order'&&r.section==='finance'&&['Open','In review'].includes(r.status)).map(r=>r.linkedId));
 return local.filter(r=>r.section==='automation'&&r.workType==='Inventory item'&&(!category||r.category===category)).map(item=>{
  const {available,loans}=stockBalance(item.history);
  const out=Array.from(loans.values()).reduce((sum,q)=>sum+q,0);
  return {item,available,out,pending:pending.has(item.id),low:available<=item.minimum};
 }).filter(r=>!attention||attention==='low'&&r.low||attention==='order'&&r.pending||attention==='out'&&r.out>0);
}
