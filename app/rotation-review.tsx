import GroupPlan from './group-plan';
import {fullDayWindows} from '../lib/group-plan';
import {regularFieldStudent} from '../lib/returning-training';
import {useState} from 'react';
import {today,type RecordData as R} from '../lib/training';
import {decemberPlan,reconcile} from '../lib/cohort-reconciliation';

export default function RotationReview({records,campus,day,manager,busy,saveMany}:{
 records:R[],campus:string,day:string,manager:boolean,busy:boolean,saveMany:(rows:R[])=>Promise<boolean>
}){
 const [am,pm]=fullDayWindows(records,campus,day);
 const id='rotation:'+campus+':'+day;
 const prior=records.find(x=>x.kind==='rotation-days'&&x.id===id);
 const students=records.filter(x=>x.kind==='students'&&x.campusId===campus&&regularFieldStudent(x,records,day));
 const [selected,setSelected]=useState<string[]>(()=>students.filter(x=>prior?.fullDay.includes(x.id)).map(x=>x.id));
 const [reason,setReason]=useState(''),[result,setResult]=useState(''),[review,setReview]=useState(false);
 const drafts=records.filter(x=>x.kind==='training-assignments'&&x.campusId===campus&&x.date===day&&x.status==='Planned');
 const names=students.filter(s=>prior?.fullDay.includes(s.id)).map(x=>x.name);
 async function publish(){
  const row={id,kind:'rotation-days',campusId:campus,name:'Training rotation '+day,status:'Published',date:day,
   fullDay:selected,reason,reviewed:true,revision:prior?.revision};
  const ok=await saveMany([row,...drafts.map(x=>({...x,status:'Confirmed'}))]);
  setResult(ok?'Published internally. No messages sent or hours awarded.':'Publication failed. Review the warning and refresh.');
  setReview(false);
 }
 return <section className="panel">
  <GroupPlan day={day} campus={campus} records={records}/>
  <h2>Full-day yard roster · {day}</h2>
  <p>{am[0]}–{am[1]} and {pm[0]}–{pm[1]} Eastern · 8 scheduled hours. Lunch excluded.</p>
  <p>{prior?'Published revision '+prior.revision+' · '+(names.join(', ')||'No full-day students'):'No published roster'}</p>
  {manager&&day>=today()&&<details><summary>Review roster and publish day</summary>
   <p>Check identity, availability, permits and equipment. Schedule returning graduates in separate supplemental lessons.</p>
   <fieldset disabled={review||busy}><legend>Regular field students</legend>
    {students.map(x=><label key={x.id}><input type="checkbox" checked={selected.includes(x.id)} onChange={e=>setSelected(e.target.checked?[...selected,x.id]:selected.filter(i=>i!==x.id))}/>{x.name} · {x.cohort||'Check cohort'}</label>)}
    {prior&&<label>Revision reason<input maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
   </fieldset>
   {!review?<button disabled={busy||!!prior&&!reason.trim()} onClick={()=>setReview(true)}>Review publication</button>:<>
    <p>{selected.length} full-day students · {drafts.length} draft lessons</p>
    {drafts.map(x=><p key={x.id}>{x.start}–{x.end} {x.phase} · {[x.studentId,x.employeeId,x.unitId].filter(Boolean).map(id=>records.find(y=>y.id===id)?.name||'Missing').join(' · ')}</p>)}
    <button disabled={busy} onClick={()=>setReview(false)}>Edit</button>
    <button disabled={busy} onClick={publish}>Approve and publish day</button>
   </>}
  </details>}
  {result&&<p role="status">{result}</p>}
  {manager&&<details><summary>December 14 cohort · attendance review</summary>
   <p>Greensboro was closed December 24–25. No absence or credit inferred. Targets through December 27 are 40 classroom and 24 field hours.</p>
   {records.filter(s=>s.kind==='students'&&s.campusId===campus&&(s.startDate==='2026-12-14'||records.some(c=>c.kind==='classes'&&c.id===s.classId&&c.startDate==='2026-12-14'))).map(s=>{
    const h=reconcile(s,{days:decemberPlan,asOf:today()<'2026-12-28'?today():'2026-12-27',verifiedIds:new Set(),closures:records});
    return <p key={s.id}>{s.name} · Scheduled {h.scheduled} h · Recorded {h.attended} h including {h.observation} observation and {h.driving} driving · {h.issues.join(' · ')}</p>;
   })}
   <p>Unmatched profiles require enrollment review. Verified credit and remaining hours require independent evidence.</p>
  </details>}
 </section>;
}
