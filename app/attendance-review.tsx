import {TrainingPacket} from './training-packet';
import {useState} from 'react';
import {attendanceCSV,attendanceTotals,attendanceWeek} from '../lib/attendance';
import {categoryPlan, type RecordData as R} from '../lib/training';
import {bulkExportAllowed} from '../lib/roles';
import {sourceAttendanceSummary} from '../lib/polischool-audit';
import './attendance-review.css';

const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const format=(n:number)=>Number(n.toFixed(2))+' h';

function download(students:R[],dates:string[]){
 const blob=new Blob([attendanceCSV(students,dates)],{type:'text/csv;charset=utf-8'});
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);
 link.download='attendance-'+dates[0]+'-to-'+dates.at(-1)+'.csv';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

function Totals({student,dates}:{student:R;dates?:string[]}){
 const t=attendanceTotals(student,dates);
 const rows=[
  ['Attendance',format(t.attendance)],['Classroom / theory',format(t.classroom)],['Pre-trip',format(t.preTrip)],
  ['Range / other yard',format(t.range)],['Road driving',format(t.road)],['Road, unclassified',format(t.roadUnclassified)],
  ['Other within instruction',format(t.other)],['Observation',format(t.observation)],['Student driving',format(t.driving)],['Night within driving',format(t.night)],
  ['Days with absence',t.absences],['Documented missed time',t.missing&&t.missed===0?'Unknown':format(t.missed)]
 ];
 return <><dl className="att-totals">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
 {t.missing>0&&<p>{t.missing} exception(s) without documented missed hours. No scheduled time assumed.</p>}</>;
}

function DayLog({student,dates}:{student:R;dates:string[]}){
 const rows=attendanceTotals(student,dates).rows;
 return <>{!rows.length&&<p>No entries for this period.</p>}
 {rows.slice().sort((a:any,b:any)=>a.date.localeCompare(b.date)).map((r:any,i:number)=>
  <div className="att-log" key={r.id||i}><strong>{r.date} · {r.attendance} · {format(Number(r.hours))}</strong>
   <div>{[r.phase,r.skill,r.mode,r.instructor||'Instructor unrecorded'].filter(Boolean).join(' · ')}</div>
   <small>{r.timeBasis||(!Number(r.hours)?'No credit':r.start&&r.end?r.start+'–'+r.end+' · '+(r.breakMinutes||0)+' min break':'Time interval unavailable')}
   {r.correctionOf?' · Corrected':''}</small></div>)}</>;
}

export function AttendanceRecord({student,records,day}:{student:R;records:R[];day:string}){
 const [open,setOpen]=useState(false);
 const week=attendanceWeek(day);
 const plan=open?categoryPlan(student,records,student.campusId):null;
 const source=open?sourceAttendanceSummary(student,records):null;
 return <details className="att-record" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>Attendance record · {student.name}</summary>
  {open&&<>
   <TrainingPacket students={[student]} records={records} day={day}/>
   <h4>Daily · {day}</h4><DayLog student={student} dates={[day]}/>
   <h4>Week of {week[0]}</h4><Totals student={student} dates={week}/>
   <details><summary>Show week entries</summary><DayLog student={student} dates={week}/></details>
   <h4>All recorded dates</h4><Totals student={student}/>
   <p>Driving is included in attendance. Night is part of driving. Attendance does not establish proficiency.</p>
   {plan?<><strong>Program plan · {format(plan.summary.credited)} applied · {format(plan.summary.remaining)} remaining</strong>
    {plan.categories.map(r=><div key={r.label}>{r.label} · {format(r.logged)} logged · {format(r.remaining)} remaining</div>)}</>:<p>Confirm the applicable program plan before calculating remaining hours.</p>}
   {source&&<p>PoliSchool snapshot through {source.asOf} · {source.credited} credited of {source.offered} offered. Excluded from the totals above.</p>}
   <details><summary>All daily records and corrections</summary>
    {(student.sessions||[]).slice().reverse().map((s:any,i:number)=><div key={s.id||i} className="att-log">
     {s.date} · {s.phase} · {s.attendance} · {format(Number(s.hours))} · {s.instructor||'Instructor unrecorded'}
     {s.correctionOf&&<div>Replaces {s.correctionOf} · {s.correctionReason}</div>}
     <small>{s.id} {s.createdAt}</small></div>)}
   </details>
  </>}
 </details>;
}

type WeekProps={students:R[];records:R[];day:string;role:string;pick:(date:string,student?:R)=>void};
export function AttendanceWeek({students,records,day,role,pick}:WeekProps){
 const dates=attendanceWeek(day);
 if(!dates.length)return <p>Choose a valid date.</p>;
 const shift=(days:number)=>pick(new Date(Date.parse(day+'T12:00Z')+days*86400000).toISOString().slice(0,10));
 return <section className="att-week" aria-label="Weekly attendance">
  {bulkExportAllowed(role)&&students.length>0&&<TrainingPacket bulk students={students} records={records} day={day}/>}
  <div className="att-week-controls"><button onClick={()=>shift(-7)}>Previous week</button>
   <strong>{dates[0]} – {dates[6]}</strong><button onClick={()=>shift(7)}>Next week</button>
   {students.length>0&&bulkExportAllowed(role)&&<><button onClick={()=>window.print()}>Print week</button><button onClick={()=>download(students,dates)}>Export week CSV</button></>}
  </div>
  <p>Saved attendance for the filtered roster. Select a day to open the daily roster. A dash means no entry.</p>
  {!students.length&&<p>No matching students.</p>}
  {students.map(s=>{
   const week=attendanceTotals(s,dates);
   return <article key={s.id}><div className="att-week-line">
    <strong>{s.name}<small>{s.cohort}</small></strong>
    {dates.map((d,i)=>{
     const rows=week.rows.filter((r:any)=>r.date===d);
     return <button key={d} aria-label={s.name+' '+d} onClick={()=>pick(d,s)}>
      <small>{labels[i]} {d.slice(-2)}</small>
      <b>{rows.length?format(attendanceTotals({...s,sessions:rows}).attendance):'—'}</b>
      {rows.some((r:any)=>r.attendance!=='Present')&&<small>{[...new Set(rows.map((r:any)=>String(r.attendance)))].join(', ')}</small>}
     </button>
    })}
    <strong>{format(week.attendance)}<small>Driving {format(week.driving)}</small></strong>
   </div><AttendanceRecord student={s} day={day} records={records}/></article>
  })}
 </section>;
}
