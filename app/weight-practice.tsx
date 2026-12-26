import {useState} from 'react';
import {supportLoads} from '../lib/weight-practice';
export default function WeightPractice(){
 const [weight,setWeight]=useState(''),[span,setSpan]=useState(''),[position,setPosition]=useState(''),[answer,setAnswer]=useState('');
 const result=position===''?null:supportLoads(Number(weight),Number(span),Number(position));
 return <section className="weight-worksheet"><style>{'@media print{body:has(.weight-worksheet) *{visibility:hidden}body:has(.weight-worksheet) .weight-worksheet,body:has(.weight-worksheet) .weight-worksheet *{visibility:visible}.weight-worksheet{position:absolute;inset:0}.weight-worksheet button{display:none}}'}</style><h3>Weight distribution practice</h3>
 <p>Model one cargo load between two supports. Predict the added load on the rear support to the nearest pound. This exercise excludes vehicle weight and cannot verify actual axle limits.</p>
 <div className="formgrid">{[['Cargo weight (lb)',weight,setWeight],['Support spacing (ft)',span,setSpan],['Distance from front support (ft)',position,setPosition],['Your rear load estimate (lb)',answer,setAnswer]].map(([label,value,set])=><label key={String(label)}>{String(label)}<input type="number" min="0" value={String(value)} onChange={e=>(set as (v:string)=>void)(e.target.value)}/></label>)}</div>
 <p role="status">{!result?'Use a positive load and spacing. Place the cargo between the supports.':answer!==''?<> {Math.round(result.rear)===Number(answer)?'Correct.':'Review the calculation.'} Rear = {weight} × {position} ÷ {span} ≈ {Math.round(result.rear)} lb. Front ≈ {Math.round(result.front)} lb.</>:'Enter your estimate to check the calculation.'}</p>
 <button type="button" onClick={()=>window.print()}>Print practice sheet</button></section>
}
