import {useState} from 'react';
import {theoryState,today,type RecordData as R} from '../lib/training';
import {historicalTheoryFor,historicalFacts,practiceCount,historyCategories,assessmentSources} from '../lib/historical-theory';

export default function HistoricalTheory({student,records}:{student:R;records:R[]}){
 const h=historicalTheoryFor(student,records);if(!h)return null;
 const t=theoryState(student);
 return <section className="panel"><h3>Theory grade: {h.averagePercent}% — {h.result}</h3>
 <p>Historical course average confirmed by campus management. {practiceCount(h)??'Unknown'} practice assessments reported.</p>
 <p>{Object.entries(h.practiceTests||{}).map(([k,v])=>k+' '+v).join(' · ')}</p>
 <p>{t.final?'Final assessment '+t.final.score+'% · '+(t.final.source||'School assessment record'):'Final evidence still needs review. A course average is separate from a final score.'}</p>
 <strong>{t.signed?'Theory completion attested':t.passed?'Review classroom hours and instructor attestation':'Review original assessment records in Grades before requesting any retake.'}</strong>
 <p>School graduation, DMV results and TPR receipts are reviewed separately.</p></section>;
}
type Review={student:R;records:R[];role:string;busy:boolean;save:(list:R[])=>Promise<boolean>};
export function HistoricalExam({student:s,records,role,busy,save}:Review){
 if(!historicalTheoryFor(s,records)||theoryState(s).final||s.theorySignoff||!['Instructor','Campus manager'].includes(role))return null;
 return <details><summary>Review external assessment records</summary>
 <form onSubmit={async e=>{
  e.preventDefault();const form=e.currentTarget,d=Object.fromEntries(new FormData(form));
  const entry={id:crypto.randomUUID(),type:'Theory final',name:'Documented historical theory final',source:d.source,date:d.date,score:Number(d.score),reference:d.reference,instructor:d.instructor,createdAt:new Date().toISOString(),historical:true,confirm:true};
  if(await save([{...s,assessments:[...(s.assessments||[]),entry]}]))form.reset();
 }}>
 <p>Use the original scored final only. Leave this pending if you only have a course average or practice counts. After saving, review hours and sign completion separately.</p>
 <label>Original source<select name="source">{assessmentSources.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Original exam date<input required type="date" name="date" max={today()} min={s.startDate}/></label>
 <label>Documented final percentage<input required type="number" min="0" max="100" step="0.01" name="score"/></label>
 <label>Original examiner<input name="instructor" required maxLength={120}/></label>
 <label>Archive or file reference<input required name="reference" minLength={4} maxLength={180}/></label>
 <label><input type="checkbox" required/> I reviewed the original assessment and confirmed this student's identity and result.</label>
 <button disabled={busy}>Record historical theory final</button></form></details>;
}
export function AcademicReview({student:s,records,role,busy,save}:Review){
 const [filter,set]=useState('');
 const h=historicalTheoryFor(s,records);
 if(!h)return null;
 const manager=['Owner','Campus manager','Regional admin'].includes(role);
 const facts=historicalFacts(s,records);
 const eligible=historyCategories.filter(category=>!facts.some(x=>x.category===category));
 const cohort=records.filter(x=>x.kind==='students'&&x.campusId===s.campusId&&h.studentIds.includes(x.id)&&[x.name,x.studentNumber].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
 return <section className="panel"><h3>Historical academic review</h3>
 <p>Record prior evidence here. This preserves the current training phase and does not award hours, issue a license or submit to TPR.</p>
 {facts.map(x=><p key={x.id}>{x.category} · {x.date} · source reviewed {x.reviewedAt?.slice(0,10)} {x.reference}</p>)}
 {manager&&eligible.length>0&&<details><summary>Record a verified certificate, result or receipt</summary>
 <form onSubmit={async e=>{
  e.preventDefault();const form=e.currentTarget,d=Object.fromEntries(new FormData(form));
  const index=historyCategories.findIndex(x=>x===d.category);
  if(!window.confirm('Confirm '+d.category+' for '+s.name+' from the selected original? This creates a permanent review.'))return;
  if(await save([{...d,id:'academic:'+s.id+':'+index,name:String(d.category),kind:'academic-review',status:'Verified source',campusId:s.campusId,studentId:s.id,confirm:true}]))form.reset();
 }}>
 <label>Evidence type<select name="category" required><option value="">Select evidence</option>{eligible.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Original event date<input type="date" min={s.startDate} max={today()} required name="date"/></label>
 <label>Student document<select required name="documentKey"><option value="">Choose attached original</option>{(s.documents||[]).filter((x:any)=>x.key&&x.category==='Other').map((x:any)=><option key={x.key} value={x.key}>{x.name}</option>)}</select></label>
 <label>Source reference<input minLength={4} maxLength={180} required name="reference"/></label>
 <label><input type="checkbox" required/> I verified the original document, event and student identity.</label>
 <button disabled={busy}>Save source review</button></form></details>}
 <details><summary>Review historical cohort ({cohort.length})</summary>
 <label>Filter by student or number<input value={filter} onChange={e=>set(e.target.value)}/></label>
 <div className="tablewrap"><table><thead><tr><th>Student</th><th>Theory</th><th>School certificate</th><th>Skills test</th></tr></thead><tbody>
 {cohort.map(x=><tr key={x.id}><td>{x.name} {x.studentNumber}</td><td>{theoryState(x).label}</td><td>{historicalFacts(x,records).some(y=>y.category==='School graduation certificate')?'Reviewed':'Check original'}</td><td>{x.testResult||'Check test record'}</td></tr>)}
 </tbody></table></div></details></section>
}
