import type {studentGroupWindows} from '../lib/group-plan';

export default function StudentGroupSchedule({windows}:{windows?:ReturnType<typeof studentGroupWindows>}){
 if(!windows?.length)return null;
 return <section className="panel" aria-label="Published group schedule">
  <h3>Published group schedule · Eastern</h3>
  <p>Check campus instructions before training. Group times do not confirm a vehicle, driving clearance or attendance.</p>
  {windows.map((w,i)=><div className="reportrow" key={w.date+w.start+i}>
   <div><strong>{w.date} · {w.start}–{w.end}</strong><small>{w.label}</small></div>
  </div>)}
 </section>;
}
