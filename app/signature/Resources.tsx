import {inventoryTypes,stockBalance,stockActions} from '../../lib/resources';
import type {RecordData as R} from '../../lib/training';
export function ResourceEditor({item,rows,change}:{item:R;rows:R[];change:(name:string,value:any)=>void}){
 const balance=stockBalance(item.history),m=item.movement;
 const update=(key:string,value:any)=>change('movement',{...m,[key]:value});
 const staff=rows.filter(x=>x.kind==='staff'&&x.campusIds?.includes(item.campusId));
 return <>
 <label>Stock code<input disabled={!!item.revision} value={item.sku||''} onChange={e=>change('sku',e.target.value.toUpperCase())}/></label>
 <label>Asset category<select value={item.category||''} onChange={e=>change('category',e.target.value)}><option value="">Select</option>{inventoryTypes.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Reorder point<input type="number" min="0" value={item.minimum??''} onChange={e=>change('minimum',e.target.valueAsNumber)}/></label>
 <label>Vendor<input value={item.vendor||''} onChange={e=>change('vendor',e.target.value)}/></label>
 <label>Related vehicle<select value={item.unitId||''} onChange={e=>change('unitId',e.target.value)}><option value="">None</option>{rows.filter(x=>x.kind==='fleet'&&x.campusId===item.campusId).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <label>Movement · {balance.available} on hand<select value={m?.action||''} onChange={e=>change('movement',e.target.value?{action:e.target.value}:null)}><option value="">No change</option>{stockActions.map(t=><option key={t}>{t}</option>)}</select></label>
 {m&&<><label>Quantity<input type="number" min="1" value={m.quantity??''} onChange={e=>update('quantity',e.target.valueAsNumber)}/></label>
 <label>Receipt or issue reference<input value={m.reference||''} onChange={e=>update('reference',e.target.value)}/></label>
 {['Check out','Return'].includes(m.action)&&<label>Employee<select value={m.employee||''} onChange={e=>update('employee',e.target.value)}><option value="">Select</option>{staff.map(s=><option key={s.id} value={s.id}>{s.name} · {balance.loans.get(s.id)||0} out</option>)}</select></label>}</>}
 <details><summary>Stock history</summary>{(item.history||[]).slice().reverse().map((x:any,i:number)=><p key={i}>{x.at} · {x.action} {x.quantity} · {x.reference} · {x.actor} {staff.find(s=>s.id===x.employee)?.name}</p>)}</details>
 </>;
}
