import {useState} from 'react';
import {blockCalendar,publishedRotationDays,fullDayWindows} from '../lib/group-plan';
import type {RecordData as R} from '../lib/training';

export default function GroupPlan({day,records,campus}:{day:string,records:R[],campus:string}){
 const [minutes,set]=useState(15);
 const days=publishedRotationDays(records).filter(r=>r.campusId===campus&&(r.blocks?.length||r.fullDay?.length)).sort((a,b)=>a.date.localeCompare(b.date));
 if(!days.length)return null;
 const name=(id:string)=>records.find(r=>r.id===id&&(r.kind==='students'&&r.campusId===campus&&r.status!=='Withdrawn'||r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(campus)))?.name;
 return <section className="group-plan"><h2>Published training blocks · Eastern</h2>
 <p>Group instruction only. Check clearance and dispatch before operating a vehicle.</p>
 <label>Calendar reminder <select value={minutes} onChange={e=>set(Number(e.target.value))}>{[5,15,30,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
 {days.map(d=>{
 const [a,b,c]=Array.isArray(d.coverage)?d.coverage:[];const [am,pm]=fullDayWindows(records,campus,d.date);
 const link=(start:string,end:string,pending=false)=><a download={'training-'+d.date+'-'+start.replace(':','')+'.ics'} href={'data:text/calendar;charset=utf-8,'+encodeURIComponent(blockCalendar(d.date,start,end,minutes,pending))}>Calendar {start}–{end}</a>;
 return <details key={d.id+day} open={day===d.date}><summary>{d.date} · {(d.blocks||[]).length} blocks · Revision {d.revision}</summary>
 {c&&<p>Incoming classroom · {name(c)||'Check staff roster'}</p>}
 {!!d.fullDay?.length&&<><h3>Full day · Lunch {am[1]}–{pm[0]}</h3>
 {(d.fullDay||[]).map((id:string)=>name(id)&&<details key={id}><summary>{name(id)}</summary>Message draft · {name(id)}, report for yard training on {d.date} from 07:00 to 16:00 ET with lunch from {am[1]} to {pm[0]}. </details>)}
 {link(am[0],am[1])} · {link(pm[0],pm[1])}</>}
 <h3>Supplemental instruction</h3>
 {(d.blocks||[]).map((slot:any,i:number)=><article key={slot.start}>
 <strong>{slot.start}–{slot.end} · {slot.conditional?'Conditional — outstanding exam or remediation only, otherwise reserve':slot.confirmationPending?'Confirm attendance':'Scheduled'}</strong>
 {a&&b&&<p>Proposed coverage · Regular group {name(i%2?b:a)||'Review'} · Returning group {name(i%2?a:b)||'Review'}</p>}
 {slot.studentIds.map((id:string)=>name(id)?<details key={id}><summary>{name(id)}</summary>Message draft · {name(id)}, {slot.conditional?'contact the campus to verify whether you still need':slot.confirmationPending?'please confirm attendance for':'you are scheduled for'} supplemental instruction on {d.date} from {slot.start} to {slot.end} ET.</details>:<p key={id}>Review unavailable student</p>)}
 {link(slot.start,slot.end,slot.conditional||slot.confirmationPending)}</article>)}</details>
 })}</section>
}

