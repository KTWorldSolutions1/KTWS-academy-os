import {manualDay,comparisonCSV} from '../lib/instructional-outbox';
import {useState} from 'react';
import type {RecordData as R} from '../lib/training';
import {completedLessonEvidence} from '../lib/training-dispatch';

export default function InstructionalOutbox({records,campus,date,busy,saveMany}:{
 records:R[],campus:string,date:string,busy:boolean,saveMany:(rows:R[])=>Promise<boolean>
}){
 const [issues,setIssues]=useState<Record<string,string>>({});
 const [notice,setNotice]=useState('');
 const {rows,stale}=manualDay(records,campus,date);
 const lessons=records.filter(x=>x.kind==='training-assignments'&&x.campusId===campus&&x.date===date&&x.status==='Completed');
 return <details className="panel"><summary>Manual reconciliation · {rows.length} attendance entries</summary>
  <p>Transfers disabled. Approval records a local decision only. Compare the actual attendance with the lesson before validating. Hours shown are session totals, not individual driving time.</p>
  {!!rows.length&&<button onClick={()=>{
   const url=URL.createObjectURL(new Blob([comparisonCSV(rows)],{type:'text/csv;charset=utf-8'}));
   const a=document.createElement('a');a.href=url;a.download='internal-review-'+date+'.csv';a.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  }}>Download private comparison CSV · internal review only</button>}
  <h3>Daily comparison · {date}</h3>
  <p>Match each entry to the signed instructor log and authorized destination record. Record discrepancies before approval. PoliSchool synchronization is disabled.</p>
  {!rows.length&&<p>No attendance entries recorded. Check the roster before closing the day.</p>}
  {stale.length>0&&<p role="alert">{stale.length} prior reviews reference superseded or missing sessions. Flag them for correction.</p>}
  {rows.map((r,i)=><article key={i}><strong>{r.name} · {r.phase} · {r.attendance}</strong>
    <p>{r.instructor||'Check instructor'} · {r.mode||'Check category'} · {r.hours} h total, including {r.driving} h driving and {r.observation} h observation · {r.status}</p>
  </article>)}
  <h3>Completed lesson reviews ({lessons.length})</h3>
  {notice&&<p role="status">{notice}</p>}
  {lessons.map(lesson=>{
   const id='instruction:'+lesson.id;
   const row=records.find(x=>x.kind==='instructional-outbox'&&x.id===id);
   const evidence=completedLessonEvidence(lesson,records);
   const next:Record<string,string>={New:'Pending',Pending:'Validated',Validated:'Approved',Failed:'Pending'};
   const status=row?.status||'New';
   async function save(status:string){
    setNotice('');
    const ok=await saveMany([{id,name:'Instructional review',kind:'instructional-outbox',campusId:campus,
     revision:row?.revision,sourceId:lesson.id,status,problem:issues[id]}]);
    setNotice(ok?'Local review saved. Nothing sent.':'Review not saved. Check the school warning.');
   }
   return <article key={id}>
    <h3>{records.find(x=>x.id===lesson.studentId)?.name} · {lesson.phase} · {lesson.start} · {status}</h3>
    <p>{evidence?evidence.instructor+' · '+evidence.attendance+' · '+evidence.hours+' h':'Missing attendance'} · Retries {row?.retries||0} {row?.problem}</p>
    {next[status]&&<button disabled={busy} onClick={()=>save(next[status])}>{{New:'Queue for review',Pending:'Validate attendance',Validated:'Approve locally',Failed:'Retry review'}[status]}</button>}
    {row&&status!=='Failed'&&<><label>Correction needed<input maxLength={300} value={issues[id]||''} onChange={e=>setIssues({...issues,[id]:e.target.value})}/></label>
     <button disabled={busy||!issues[id]?.trim()} onClick={()=>save('Failed')}>Flag problem</button></>}
   </article>;
  })}
 </details>;
}
