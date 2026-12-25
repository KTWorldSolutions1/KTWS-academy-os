import {useState,useEffect} from 'react';
import {itinerary} from '../lib/instructor-itinerary';
import type {RecordData as R} from '../lib/training';

export default function InstructorItinerary({records,employeeId,go}:{records:R[],employeeId:string,go:(page:string)=>void}){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),30000);return ()=>clearInterval(timer);},[]);
 const {lessons,time}=itinerary(records,employeeId,now);
 const names=new Map(records.map(x=>[x.id,x.name]));
 return <section className="panel" aria-label="Teaching today">
  <h2>My instruction today · ET</h2>
  {!lessons.length&&<p>No current or upcoming confirmed lessons. Check dispatch before starting training.</p>}
  {lessons.map(x=><p key={x.id}><strong>{x.start<=time?'Now':'Upcoming'} · {x.start}–{x.end} · {x.phase}</strong><br/>
   {names.get(x.studentId)||'Check roster'} · {names.get(x.unitId)||'No truck listed'} · {x.lessonObjective}
   {x.supplemental===true?' · Supplemental':''}</p>)}
  <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
   {Object.entries({'yard-rotation':'Yard turns',dispatch:'Road & dispatch',courses:'Attendance','maneuver-grading':'Skills','driver-playbook':'Lessons',closeout:'Daily review'}).map(([page,label])=>
    <button key={page} style={{minHeight:46}} onClick={()=>go(page)}>{label}</button>)}
  </div>
 </section>;
}
