import {PaperTrainingSummary} from './paper-training';
import {useTuition,TuitionSummary} from './tuition-summary';
import {historicalLedger} from '../lib/polischool-audit';
import {studentLifecycle} from '../lib/student-lifecycle';
'use client';
import {AttendanceRecord} from './attendance-review';
import {campusTimeZone} from '../lib/communication-policy';
import StudentGroupSchedule from './student-group-schedule';
import {studentGroupWindows} from '../lib/group-plan';
import {useEffect,useState} from 'react';
import StudentAvatar from './student-avatar';
import CampusProgramPolicy from './campus-program-policy';
import {sourceAttendanceSummary} from '../lib/polischool-audit';
import {classAPolicy} from '../lib/campus-training-policy';
import {ArrowRight,BookOpen,CalendarDays,CheckCircle2,ClipboardCheck,FileCheck2,GraduationCap,ShieldAlert,Truck,UserRound} from 'lucide-react';
import type {RecordData as R} from '../lib/training';
import CategoryPlan from './category-plan';
import {recordedTrainingHours,categoryHourProgress,activeSessions,skills,theoryState,instructionHours,latestSkill} from '../lib/training';
import {drivingTimeSummary} from '../lib/attendance';
import {studentPlan} from '../lib/operations';
import {scheduleForStudent,unresolvedVehicleDefects} from '../lib/training-dispatch';
import {historicalFacts,historicalTheoryFor} from '../lib/historical-theory';
import {graduationReadiness} from '../lib/enterprise';
import {lessonProgress} from '../lib/lesson-checkoffs';
import {reviewProgress,FEDERAL_THEORY_CODES,FEDERAL_RANGE_CODES,FEDERAL_ROAD_CODES} from '../lib/driver-training-plan';
import {moduleAllowed} from '../lib/roles';
type Props={demo?:boolean;student:R;records:R[];role:string;onPage:(page:string)=>void};
const stepLabels=['Enrolled','Classroom','Waiting for permit','Yard','Road','Test preparation','Graduated'];
function percent(achieved:number,target:number){return target>0?Math.min(100,Math.max(0,Math.round(achieved/target*100))):0;}
export default function Student360({student:s,records,role,onPage,demo=false}:Props){
 const ledgerView=useTuition(role,records,!demo);
 const date=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
 if(!moduleAllowed(role,'courses'))return <div className="student-360"><div className="s360-hero"><div className="s360-mark"><StudentAvatar demo={demo} studentId={s.id} name={s.name}/></div><div><h3>Student at a glance</h3><p>{s.name} · {s.program||'Program not specified'} · {studentLifecycle(s,records).label}</p></div></div><div className="s360-block"><h3>Basic school information</h3><TuitionSummary ledger={ledgerView} students={[s]}/><p>Class: {records.find(r=>r.id===s.classId)?.name||s.cohort||'Not assigned'}</p><p>Campus: {records.find(r=>r.id===s.campusId)?.name||'Assigned campus'}</p><small>Open the student's permitted contact details in Overview. Training, funding and restricted documents are available only to authorized school roles.</small></div></div>;
  const plan=studentPlan(s,records,date),theory=theoryState(s),ready=graduationReadiness(s,records);
 const road=drivingTimeSummary(s),sessions=activeSessions(s),policy=classAPolicy(s,records);
 const assigned=scheduleForStudent(s.id,records).filter(x=>x.date>=date&&['Planned','Confirmed'].includes(x.status)).slice(0,5);
 const checklist=Array.isArray(s.documents)?s.documents:[];
 const className=plan.cls?.name||s.cohort||'Not assigned';
 const training=[
  {key:'Classroom',label:'Classroom',value:instructionHours(s,'Classroom'),target:policy?.state==='NC'?50:policy?.state==='TX'?54:Number(s.targetTheory||0)},
  {key:'Yard',label:'Practice yard',value:policy?.state==='NC'?instructionHours(s,'Yard'):recordedTrainingHours(s,'Yard'),target:policy?.state==='TX'?61:policy?.state==='NC'?50:Number(s.targetYard||0)},
  {key:'Road',label:'Road attendance incl. observation',value:recordedTrainingHours(s,'Road'),target:policy?.state==='TX'?58:policy?.state==='NC'?60:Number(s.targetRoad||0)}
 ];
 const skillList=[...skills.Yard,...skills.Road],proficient=skillList.filter(name=>latestSkill(s,name)?.level==='Proficient').length;
 const ledger=historicalLedger(s,records),life=studentLifecycle(s,records),currentStep=life.paused||life.label.includes("reopened")?-1:life.index;
 const nextSteps:string[]=[];
 const facts=historicalFacts(s,records);
 if(!plan.cls)nextSteps.push('Assign a class and confirm its dates.');
 if(!checklist.some((d:any)=>d.verified===true))nextSteps.push('Have the office check the documents it is authorized to review.');
 if(s.status==='Classroom'&&!theory.signed)nextSteps.push(historicalTheoryFor(s,records)?'Review the archived final and instructor sign-off in Grades before requesting a retake.':'Complete the theory final, planned hours and instructor sign-off.');
 if(s.status==='Yard'&&proficient<skills.Yard.length)nextSteps.push('Practice and have the instructor check the remaining yard skills.');
 if(s.status==='Road'&&proficient<skillList.length)nextSteps.push('Continue the recorded road skill evaluations.');
 if(s.status==='Test preparation'&&!ready.ready)nextSteps.push('Review training and testing requirements before graduation.');
 const driverReview=reviewProgress(records,s);
 const units=lessonProgress(records,s);const unitsCompleted=units.filter(x=>x.status==='Completed').length;
 const viewSupport=moduleAllowed(role,'operations');
 const viewPayments=moduleAllowed(role,'finance');
 return <div className="student-360">
  <div className="s360-hero"><div className="s360-mark"><StudentAvatar demo={demo} studentId={s.id} name={s.name}/></div><div><p className="eyebrow">ONE STUDENT · COMPLETE JOURNEY</p><h3>Student 360</h3><p>{className} · {s.program||'Program not specified'} · {studentLifecycle(s,records).label}</p><small>Enrollment: {s.registrationStatus||'Not confirmed'} · Funding: {s.fundingType||'Not assigned'} · Student ID: {s.studentNumber||'Not recorded'}</small></div></div>
  <section className="s360-block"><h3>Current stage · {life.label}</h3>{life.graduated&&<p>Training assignment · {s.status}. Check training evidence separately.</p>}{facts.map(f=><p key={f.id}>{f.category} · {f.date} · verified original</p>)}<div className="s360-timeline">{stepLabels.map((step,index)=><span key={step} className={index===currentStep?'current':currentStep>index?'past':''}>{index<currentStep?<CheckCircle2 size={13}/>:index===currentStep?<span aria-hidden="true">●</span>:null}{step.replace('Enrolled','Enrolled').replace('Test preparation','Testing')}</span>)}</div><small>The stage shows the saved class location. Earlier steps are not proof of completion.</small></section>
  <CampusProgramPolicy records={records} student={s} compact/><section className="s360-block"><h3>Training hours recorded</h3><PaperTrainingSummary student={s} records={records}/>{ledger&&<p>{ledger.reportedCredited!=null?'PoliSchool displayed ' + ledger.reportedCredited + ' h (includes future-period credit). ':''}PoliSchool through {ledger.asOf} · {ledger.credited} h + later attendance · {ledger.subsequent} h. {ledger.comparisonTotal===null?"Review excess dated hours before combining.":"Cumulative attendance · "+ledger.comparisonTotal+" h."} Only documented activities count toward category goals.</p>}<AttendanceRecord student={s} records={records} day={new Date().toLocaleDateString('en-CA',{timeZone:campusTimeZone(records.find(x=>x.id===s.campusId&&x.kind==='campuses'))||'America/New_York'})}/><CategoryPlan student={s} records={records} campus={s.campusId}/><AttendanceComparison student={s} records={records}/><p className="notice"><b>Recorded classroom instruction · {instructionHours(s,'Classroom')} h</b>{training[0].target>0?' of '+training[0].target+' planned hours':' · Plan target pending'}{s.reportedClassroomHours!=null&&s.reportedClassroomHours!==''&&<> · Separately reported classroom time · {Number(s.reportedClassroomHours)} h pending verification. Excluded from the recorded total.</>} Review dated attendance and sign-off before confirming completion.</p><div className="s360-hours">{training.map(row=><div key={row.key} className="s360-hour"><div><strong>{row.label}</strong><span>{row.value} hrs {row.target>0?' / '+row.target+' planned':' recorded'}</span></div><div className="s360-progress"><span style={{width:percent(row.value,row.target)+'%'}}/></div></div>)}</div><div className="s360-mini-stats"><span><BookOpen size={15}/> Theory: {theory.label}</span><span><Truck size={15}/> Student driving: {road.studentDrivingHours} hrs</span><span><UserRound size={15}/> Riding along: {road.observationHours} hrs</span><span><ClipboardCheck size={15}/> Skills checked: {proficient} of {skillList.length}</span></div><p>{recordedTrainingHours(s)} total recorded hours · {categoryHourProgress(s,records).remaining} hours remaining across category goals. Excess hours in one category do not replace another. Night driving and proficiency require separate verification.</p><small>Yard and road totals include observation. Road observation and instruction are tracked separately. Hours are not regulatory certification.</small></section>
  <section className="s360-block"><h3><ClipboardCheck size={18}/> 25-day driver readiness & missing skills</h3>
  <p><b>{driverReview.daysReviewed}/25</b> training days with recorded instructor reviews. {driverReview.federalTopicsNotYetReviewed.length} / 49 federal theory, range or road topics await documented instructional review.</p>
  <div className="s360-mini-stats">{[['Theory',FEDERAL_THEORY_CODES],['Range',FEDERAL_RANGE_CODES],['Road',FEDERAL_ROAD_CODES]].map(([label,codes]:any)=><span key={label}>{label}: {codes.filter((c:string)=>!driverReview.federalTopicsNotYetReviewed.includes(c)).length}/{codes.length} daily topics reviewed</span>)}</div>
  {driverReview.openGaps.length>0&&<p className="s360-alert">Needs individual follow-up: {driverReview.openGaps.slice(0,10).join(', ')}{driverReview.openGaps.length>10?' and more':''}</p>}
  <button disabled={!moduleAllowed(role,'driver-playbook')} onClick={()=>onPage('driver-playbook')}>Open daily instructor playbook</button>
  <p className="footnote">Daily review is instructional coverage, not certified proficiency. Verify federal theory assessments, individual range and road skill evaluations and actual student training logs separately.</p>
  </section>{units.length>0&&<section className="s360-block"><h3><BookOpen size={18}/> Approved lessons</h3><p>{unitsCompleted} of {units.length} approved lessons recorded complete. Missing checkoffs do not mean the student was absent.</p>{units.slice(0,6).map(unit=><div className="s360-next" key={unit.unitId}><div><strong>{unit.name}</strong><small>{unit.phase} · {unit.status}{unit.completedOn?' · '+unit.completedOn:''}</small></div></div>)}{units.length>6&&<p className="muted">{units.length-6} more lessons in the school plan.</p>}<button onClick={()=>onPage('lesson-checkoffs')}>Open lesson checkoffs</button><small>Lesson checkoffs point to saved instructor evidence; they do not add attendance or constitute FMCSA certification.</small></section>}
   <StudentGroupSchedule windows={studentGroupWindows(s,records,date)}/>
   {assigned.length>0&&<section className="s360-block"><h3><CalendarDays size={18}/> Next training lessons</h3>{assigned.map(a=>{const instructor=records.find(r=>r.id===a.employeeId)?.name||'Instructor not available',vehicle=records.find(r=>r.id===a.unitId),held=!!a.unitId&&unresolvedVehicleDefects(records,a.unitId).length>0;return <div className="s360-next" key={a.id}><div><strong>{a.date} · {a.start}–{a.end}</strong><small>{a.phase} · {instructor}{vehicle?' · '+vehicle.name:''}</small><small>{a.lessonObjective||'Lesson goal pending'}</small>{held&&<small className="s360-alert">Truck defect needs manager review before training.</small>}</div><span className="badge">{a.status}</span></div>;})}</section>}
  <section className="s360-block"><h3>Paperwork and next steps</h3><TuitionSummary ledger={ledgerView} students={[s]}/><div className="s360-mini-stats"><span><FileCheck2 size={15}/> {checklist.length} file(s) visible to your role</span><span><CheckCircle2 size={15}/> {checklist.filter((d:any)=>d.verified===true).length} reviewed</span></div>{nextSteps.length?<div className="s360-todo">{nextSteps.map((step,index)=><p key={index}><span>○</span>{step}</p>)}</div>:<p className="muted">No additional automatic next steps from the available records. The school still needs its full manual review.</p>}{viewSupport&&plan.tasks.length>0&&<><h4>Open help requests</h4>{plan.tasks.slice(0,5).map(task=><p key={task.id} className="s360-next"><strong>{task.name}</strong><small>Due {task.due||'Not recorded'} · {task.status}</small></p>)}</>}{viewPayments&&s.fundingStatus&&<p className="muted">Funding status: {s.fundingStatus} — confirm original source documentation.</p>}</section>
  <section className="s360-block"><h3><ShieldAlert size={19}/> Remaining instructional completion review</h3><p>{ready.ready?'School training checklist has no recorded gaps.':'School checklist still shows '+ready.gaps.length+' item(s) needing review.'}</p>{ready.gaps.length>0&&<details><summary>View school training checklist</summary><div className="s360-todo">{ready.gaps.map((gap,i)=><p key={i}><span>○</span>{gap}</p>)}</div></details>}<small>Not a CDL eligibility decision, state inspection clearance, or FMCSA TPR submission.</small></section>
  <div className="s360-actions">{moduleAllowed(role,'student-payments')&&<button onClick={()=>onPage('student-payments')}><CalendarDays size={17}/> Tuition & payments <ArrowRight size={15}/></button>}{moduleAllowed(role,'student-id-studio')&&<button onClick={()=>onPage('student-id-studio')}><UserRound size={17}/> Upload profile photo / create badge <ArrowRight size={15}/></button>}{moduleAllowed(role,'student-communications')&&<button onClick={()=>onPage('student-communications')}><CalendarDays size={17}/> Email or text this student <ArrowRight size={15}/></button>}{moduleAllowed(role,'document-center')&&<button onClick={()=>onPage('document-center')}><FileCheck2 size={17}/> Open private enrollment files <ArrowRight size={15}/></button>}{moduleAllowed(role,'courses')&&<button onClick={()=>onPage('courses')}><ClipboardCheck size={17}/> Go to training <ArrowRight size={15}/></button>}{viewSupport&&<button onClick={()=>onPage('operations')}>View student help <ArrowRight size={15}/></button>}</div>
 </div>;
}


function AttendanceComparison({student,records}:{student:R;records:R[]}){const v=sourceAttendanceSummary(student,records);return v?<p className="notice"><b>PoliSchool credited attendance: {v.reportedCredited??v.credited} / {v.reportedOffered??v.offered} h{v.reportedCredited!=null?' displayed; ' + v.credited + ' h through cutoff':''}</b> · as of {v.asOf}. Academy OS dated training through the same date: {v.recordedThroughDate} h. {v.difference===0?'Totals match; verify category evidence separately.':<>Difference: {v.difference} h — category/evidence reconciliation pending.</>} Source credits may include excused time and do not establish actual driving or category completion.</p>:null;}
