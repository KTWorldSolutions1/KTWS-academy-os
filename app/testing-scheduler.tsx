import {studentLifecycle} from '../lib/student-lifecycle';
import {studentTestingChecks} from '../lib/yard-rotation';
import {useState} from 'react';
import {campusOf} from '../lib/enterprise';
import {testingStatuses,testingTypes} from '../lib/campus-workflows';
import {today,type RecordData as R} from '../lib/training';

type Props={records:R[];busy:boolean;saveMany:(records:R[])=>Promise<boolean>};
const readinessChoices=['Needs review','Not ready','Ready'];
export default function TestingScheduler({records,busy,saveMany}:Props){
 const students=records.filter(r=>r.kind==='students'&&!['Graduated','Withdrawn'].includes(r.status));
 const [studentId,setStudentId]=useState('');
 const [readinessFilter,setReadinessFilter]=useState('All students');
 const [readiness,setReadiness]=useState('Needs review');
 const [notes,setNotes]=useState('');
 const [appointment,setAppointment]=useState<R|null>(null);
 const student=students.find(r=>r.id===studentId);
 const bookings=records.filter(r=>r.kind==='test-bookings').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 const readinessFor=(id:string)=>records.find(r=>r.kind==='test-readiness'&&r.studentId===id);
 function selectStudent(id:string){
  const prior=readinessFor(id);
  setStudentId(id);setReadiness(prior?.status||'Needs review');setNotes(prior?.notes||'');
 }
 function startBooking(pupil:R){
  setAppointment({id:crypto.randomUUID(),kind:'test-bookings',name:pupil.name+' skills test',studentId:pupil.id,campusId:campusOf(pupil,records),status:'Scheduled',testType:readinessFor(pupil.id)?.status==='Ready'?'CDL skills test':'Mock skills test',date:today(),start:'09:00',end:'10:00',location:'',examiner:''});
 }
 return <>
  <section className="panel">
   <h2>Student test readiness</h2>
   <p className="muted">Record an instructor’s readiness review before booking an official test. Mock tests can be scheduled during training.</p>
   <label className="standalone">Filter by readiness<select value={readinessFilter} onChange={e=>setReadinessFilter(e.target.value)}><option>All students</option>{readinessChoices.map(x=><option key={x}>{x}</option>)}</select></label>
   <div className="tablewrap"><table><thead><tr><th>Student</th><th>Current stage</th><th>Readiness</th><th>Follow-up checks</th><th>Review or book</th></tr></thead><tbody>
    {students.filter(pupil=>readinessFilter==='All students'||(readinessFor(pupil.id)?.status||'Needs review')===readinessFilter).map(pupil=><tr key={pupil.id}><td>{pupil.name}</td><td>{studentLifecycle(pupil,records).label}</td><td>{readinessFor(pupil.id)?.status||'Needs review'}{readinessFor(pupil.id)?.notes&&<small style={{display:'block'}}>{readinessFor(pupil.id)?.notes}</small>}</td><td><details><summary>Review blockers</summary><ul>{studentTestingChecks(pupil).map(check=><li key={check}>{check}</li>)}{readinessFor(pupil.id)?.status==='Ready'&&!bookings.some(r=>r.studentId===pupil.id&&r.status==='Scheduled')&&<li>Office: choose a test appointment.</li>}</ul></details></td><td><div className="reportactions"><button type="button" onClick={()=>selectStudent(pupil.id)}>Review readiness<span className="sr-only"> for {pupil.name}</span></button><button type="button" onClick={()=>startBooking(pupil)}>Book test<span className="sr-only"> for {pupil.name}</span></button></div></td></tr>)}
   </tbody></table></div>
   {!students.length&&<p>No active students in this campus view.</p>}
  </section>
  {student&&<section className="panel"><div className="sectionhead"><h2>Readiness review for {student.name}</h2><button type="button" onClick={()=>setStudentId('')}>Close review</button></div>
   <form onSubmit={async e=>{e.preventDefault();const previous=readinessFor(student.id);if(await saveMany([{...previous,id:'test-ready:'+student.id,kind:'test-readiness',name:student.name+' readiness',campusId:campusOf(student,records),studentId:student.id,status:readiness,notes}]))setStudentId('');}}>
    <label>Readiness<select value={readiness} onChange={e=>setReadiness(e.target.value)}>{readinessChoices.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Evidence or remaining items<textarea required maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Training records, maneuver results, and items to verify before testing"/></label>
    <button className="primary" disabled={busy}>Save readiness review</button>
   </form>
  </section>}
  {appointment&&<section className="panel"><div className="sectionhead"><h2>{appointment.name}</h2><button type="button" onClick={()=>setAppointment(null)}>Close booking</button></div>
   <form onSubmit={async e=>{e.preventDefault();if(await saveMany([appointment]))setAppointment(null);}}>
    <div className="formgrid">
     <label>Test type<select value={appointment.testType} onChange={e=>setAppointment({...appointment,testType:e.target.value})}>{testingTypes.map(x=><option key={x}>{x}</option>)}</select></label>
     <label>Date<input required type="date" value={appointment.date} onChange={e=>setAppointment({...appointment,date:e.target.value})}/></label>
     <label>Start time<input required type="time" value={appointment.start} onChange={e=>setAppointment({...appointment,start:e.target.value})}/></label>
     <label>End time<input required type="time" value={appointment.end} onChange={e=>setAppointment({...appointment,end:e.target.value})}/></label>
     <label>Testing location<input required maxLength={200} value={appointment.location} onChange={e=>setAppointment({...appointment,location:e.target.value})}/></label>
     <label>Instructor<select value={appointment.employeeId||''} onChange={e=>setAppointment({...appointment,employeeId:e.target.value})}><option value="">Unassigned</option>{records.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.accessRole==='Instructor'&&x.campusIds?.includes(appointment.campusId)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     <label>Test vehicle<select value={appointment.unitId||''} onChange={e=>setAppointment({...appointment,unitId:e.target.value})}><option value="">Unassigned</option>{records.filter(x=>x.kind==='fleet'&&x.campusId===appointment.campusId&&x.status==='Ready').map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     {appointment.status==='Completed'&&<><label>Documented outcome<select value={appointment.result||''} onChange={e=>setAppointment({...appointment,result:e.target.value})}><option value="">Result unavailable</option><option>Passed</option><option>Needs remediation</option></select></label>
     {appointment.result&&<label>Evidence reference<input required maxLength={600} value={appointment.resultEvidence||''} onChange={e=>setAppointment({...appointment,resultEvidence:e.target.value})}/></label>}
     {appointment.result==='Needs remediation'&&<label>Remediation plan<textarea required maxLength={1000} value={appointment.remediation||''} onChange={e=>setAppointment({...appointment,remediation:e.target.value})}/></label>}</>}
     <label>Examiner<input required maxLength={150} value={appointment.examiner} onChange={e=>setAppointment({...appointment,examiner:e.target.value})}/></label>
     {bookings.some(r=>r.id===appointment.id)&&<label>Appointment status<select value={appointment.status} onChange={e=>setAppointment({...appointment,status:e.target.value,result:''})}>{testingStatuses.map(x=><option key={x}>{x}</option>)}</select></label>}
    </div>
    <button className="primary" disabled={busy}>Save test appointment</button>
   </form>
  </section>}
  <section className="panel"><h2>Testing schedule</h2><p className="muted">Appointment times are Eastern.</p>{!bookings.length?<p>No test appointments recorded.</p>:<div className="tablewrap"><table><thead><tr><th>Student</th><th>Test</th><th>Date and time</th><th>Location</th><th>Examiner</th><th>Status</th><th>Action</th></tr></thead><tbody>
   {bookings.map(r=><tr key={r.id}><td>{records.find(x=>x.id===r.studentId)?.name||r.name}</td><td>{r.testType}</td><td>{r.date} · {r.start}–{r.end}</td><td>{r.location}</td><td>{r.examiner}</td><td>{r.status} {r.result} {r.remediation&&<p>{r.remediation}</p>}<small>{[r.employeeId,r.unitId].filter(Boolean).map(id=>records.find(x=>x.id===id)?.name).join(' · ')}</small></td><td>{r.status==='Scheduled'&&<button type="button" onClick={()=>setAppointment({...r})}>Edit appointment</button>}</td></tr>)}
  </tbody></table></div>}</section>
 </>;
}
