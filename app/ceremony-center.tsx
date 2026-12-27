import {type RecordData as R} from '../lib/training';
import {ceremonyFor,lifecycleSummary} from '../lib/ceremony-recognition';
export default function CeremonyCenter({records,student,compact=false}:{records:R[];student?:R;compact?:boolean}){
 const people=student?[student]:records.filter(r=>r.kind==='students'&&ceremonyFor(r,records));
 if(!people.length)return null;
 return <section className="panel"><h2>Graduation recognition & remaining training</h2><p>Cohort recognition celebrates the ceremony. Course completion, federal certification, testing and CDL issuance each require their own evidence. Individual ceremony attendance has not been recorded.</p>
 <details open={!compact}><summary>{people.length} students · view recognition and remaining requirements</summary>{people.map(s=>{const x=lifecycleSummary(s,records);return <article key={s.id} className="studenthistory"><h3>{s.name} {s.studentNumber&&('· '+s.studentNumber)}</h3><span className="badge good">{x.ceremony}</span> <span>{x.ceremonyDate}</span>
 <dl>{[['School graduation',x.school],['Instructional course completion',x.course],['ELDT theory',x.theory],['ELDT behind the wheel',x.btw],['TPR submission',x.tpr],['CDL skills testing',x.testing],['CDL issuance',x.cdl],['Post-graduation training',x.postTraining]].map(([label,value])=><div key={label}><dt><b>{label}</b></dt><dd>{value}</dd></div>)}</dl>
 {x.flags.map((flag:string)=><p className="notice" key={flag}>{flag}</p>)}<details><summary>{x.remaining.length} existing evidence review items</summary><ul>{x.remaining.map(g=><li key={g}>{g}</li>)}</ul><p>These are current school checklist items, not a legal eligibility determination. Verify the approved program requirements.</p></details></article>})}</details></section>;
}
