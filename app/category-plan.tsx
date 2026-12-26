import {categoryPlan,type RecordData as R} from '../lib/training';
export default function CategoryPlan({student,records,campus}:{student:R;records:R[];campus:string}){
 const plan=categoryPlan(student,records,campus);
 if(!plan)return null;
 const amount=(n:number)=>Number(n.toFixed(2));
 return <details><summary>Individual training plan · {amount(plan.summary.remaining)} h remaining</summary>
 <p>Planning estimate from current records. Surplus hours stay in their category. Review evidence and eligibility before scheduling.</p>
 {plan.categories.map(row=><div className="sg-line" key={row.label}><b>{row.label}</b><span>{amount(row.logged)} of {row.required} h · {amount(row.remaining)} h remaining</span></div>)}
 </details>;
}
