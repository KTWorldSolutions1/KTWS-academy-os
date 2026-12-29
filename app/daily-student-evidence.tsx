import StudentDailyLog from './student-daily-log';
import {useState} from 'react';
import {dailyStudentEvidence} from '../lib/instructor-closeout';
import {fieldClock,fieldZone} from '../lib/field-time';
import {exchangeCSV} from '../lib/polischool-bridge';
import type {RecordData as R} from '../lib/training';

export default function DailyStudentEvidence({records,campus,day,employee,onStudent,compact=false,role,saveMany,busy}:{records:R[];campus:string;day:string;employee?:string;onStudent:(id:string)=>void;compact?:boolean;role?:string;saveMany?:(rows:R[])=>Promise<boolean>;busy?:boolean}){
 const [search,setSearch]=useState('');
 const report=dailyStudentEvidence(records,campus,day,employee),zone=fieldZone(records,campus);
 const learners=report.students.filter(x=>[x.student.name,x.student.studentNumber].some(n=>String(n||'').toLowerCase().includes(search.trim().toLowerCase())));
 const clock=(s:string)=>fieldClock(s,zone).time.slice(0,5);
 const saveReport=()=>{
  const rows=learners.flatMap(x=>{
   const s=x.student,base=[s.studentNumber||'',s.name,day];
   return [
    ...(x.duty?[[...base,'Presence check-in (no training credit)',x.duty.id,'','','',x.duty.status,clock(x.duty.checkedAt),'','','',report.name(x.duty.employeeId),'','','Scheduled duty; review actual training']]:[]),
    ...x.sessions.map((y:any)=>[...base,'Attendance',y.id,y.phase,y.skill,y.mode,y.attendance,y.start||'',y.end||'',y.hours,'',y.instructor,report.name(y.unitId),y.mood||'',y.notes||'']),
    ...x.yard.map(y=>[...base,'Operational yard turn',y.id,'Yard',y.activity,y.mode,y.status,clock(y.startedAt),clock(y.endedAt),'',y.status==='Completed'?y.minutes:'',report.name(y.employeeId),report.name(y.unitId),'',y.notes||'']),
    ...x.evaluations.map((y:any)=>[...base,'Evaluation',y.id,y.phase,y.skill,'',y.signed?'Signed':'Not signed','','','','',y.instructor, '',y.level,y.notes||'']),
    ...x.assignments.map(y=>[...base,'Truck assignment (no credit)',y.id,y.phase,y.roadDriverId===s.id?'Current road driver':'Rostered','',''+y.status,clock(y.startedAt),clock(y.endedAt),'','',report.name(y.employeeId),report.name(y.unitId),'',y.roadDriverId===s.id?y.roadNotes||'':'']),
    ...x.planned.map(y=>[...base,'Planned lesson (no credit)',y.id,y.phase,y.lessonObjective,'',y.status,y.start,y.end,'','',report.name(y.employeeId),report.name(y.unitId),'',''])
   ];
  });
  for(const r of report.handoffs)rows.push(['','',day,'Instructor update',r.id,'Yard','','',r.status,'','','','',report.name(r.employeeId),'','',r.notes||'']);
  const file=URL.createObjectURL(new Blob([exchangeCSV(['student_number','student','date','record_type','source_id','phase','activity','participation','status','start_local','end_local','attendance_hours','operational_minutes_only','instructor','truck','progress','notes'],rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=file;a.download='daily-instruction-'+day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(file),30000);
 };
 return <section className={compact?'daily-evidence':'panel daily-evidence'} aria-label="Student training for the selected day">
  <div className="sectionhead"><div><h2>Student training · {day}</h2><p className="muted">{report.students.length} students with dated evidence or assignments. Posted attendance and separately recorded operational time are shown without counting the same activity twice.</p></div>{!compact&&<button onClick={saveReport}>Download daily training report</button>}</div>
  {!compact&&<label>Find student<input placeholder="Name or student number" value={search} onChange={e=>setSearch(e.target.value)}/></label>}
  {!learners.length&&<p>No matching dated student records or assignments. No absence or hours are inferred.</p>}
  {learners.map(x=><details key={x.student.id} className="daily-evidence-student"><summary><strong>{x.student.name}</strong><span>{x.totals.attendance} h attendance · {x.totals.road} h road driving · {x.yardDriving} min yard timer · {x.evaluations.length} grades</span></summary>
   {x.duty&&<p>Present check-in · {clock(x.duty.checkedAt)} · scheduled duty, not credited hours.</p>}<div className="daily-evidence-metrics"><span>Classroom <b>{x.totals.classroom} h</b></span><span>Posted pre-trip / range <b>{x.totals.preTrip+x.totals.range} h</b></span><span>Posted road driving <b>{x.totals.road} h</b></span><span>Posted observation <b>{x.totals.observation} h</b></span><span>Actual driving (posted subset) <b>{x.totals.driving} h</b></span><span>Unclassified road <b>{x.totals.roadUnclassified} h</b></span><span>Yard timer: wheel / observing / pre-trip <b>{x.yardDriving} / {x.yardObservation} / {x.preTrip} min</b></span></div>
   {!!x.sessions.length&&<><h4>Attendance &amp; booked time</h4>{x.sessions.map((r:any)=><div className="daily-evidence-line" key={r.id}><strong>{r.phase} · {r.skill||r.mode||'Training'} · {r.attendance}</strong><span>{r.start&&r.end?r.start+'–'+r.end+' · ':''}{r.hours} h · {r.mode||'Unclassified'} · {r.instructor||'Unspecified instructor'} {report.name(r.unitId)}</span>{r.mood&&<small>Progress: {r.mood}</small>}{r.notes&&<p>{r.notes}</p>}</div>)}</>}
   {!!x.yard.length&&<><h4>Yard rotation activity · separate evidence</h4>{x.yard.map(r=><div key={r.id} className="daily-evidence-line"><strong>{r.activity} · {r.mode} · {r.status}</strong><span>{clock(r.startedAt)}{r.endedAt?'–'+clock(r.endedAt):''}{r.status==='Completed'?' · '+r.minutes+' min':''} · {report.name(r.employeeId)} · {report.name(r.unitId)}</span>{r.notes&&<p>{r.notes}</p>}</div>)}</>}
   {!!x.evaluations.length&&<><h4>Maneuver / skill progress</h4>{x.evaluations.map((r:any,i:number)=><div key={r.id||i} className="daily-evidence-line"><strong>{r.skill} · {r.level}</strong><span>{r.instructor||'Unknown instructor'} · {r.signed?'Signed':'Not signed'}</span>{r.notes&&<p>{r.notes}</p>}</div>)}</>}
   {!!x.assignments.length&&<><h4>Truck assignments · not attendance</h4>{x.assignments.map(r=><div key={r.id} className="daily-evidence-line"><strong>{report.name(r.unitId)} · {r.phase} · {r.status}</strong><span>{report.name(r.employeeId)}{r.roadDriverId===x.student.id?' · Current road driver':''}</span>{r.roadDriverId===x.student.id&&r.roadNotes&&<p>{r.roadNotes}</p>}</div>)}</>}
   {!!x.planned.length&&<details><summary>Scheduled training ({x.planned.length}) · not credit</summary>{x.planned.map(r=><p key={r.id}>{r.start}–{r.end} · {r.phase} · {r.lessonObjective} · {r.status}</p>)}</details>}
   {!compact&&<details><summary>View / edit daily log</summary><StudentDailyLog key={x.student.id+day} student={x.student} records={records} day={day} role={role} saveMany={saveMany} busy={busy}/></details>}<button onClick={()=>onStudent(x.student.id)}>Open student record</button>
  </details>)}
  {!!report.handoffs.length&&<><h3>Instructor daily updates</h3>{report.handoffs.map(r=><div key={r.id} className="daily-evidence-line"><strong>{report.name(r.employeeId)}</strong><p>{r.notes}</p></div>)}</>}
  <p className="muted">Only saved dated attendance contributes to posted totals. Yard timers and assigned truck rosters are not additional credit. Unposted Digital Logs must be reviewed in Academy One.</p>
 </section>;
}
