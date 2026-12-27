import {studentLifecycle} from './student-lifecycle.ts';
import {categoryPlan, type RecordData as R} from './training.ts';
import {assignmentSlotIssue} from './intelligence-actions.ts';
import {instructorCredentialWarnings} from './staff-credentials.ts';
import {dispatchRecordProblem,validateTrainingDispatch,unresolvedVehicleDefects} from './training-dispatch.ts';
import {publishedRotationDays,validCalendarDay} from './group-plan.ts';
import {enterpriseManagers} from './academy-enterprise.ts';
import {timeMinutes} from './staff-scheduling.ts';

// Conservative planning window only. No eligibility decisions or bookings.
export function capacityWindow(rows:R[],role:string,campus:string,day:string,start:string,end:string,requested:number){
 const minutes=timeMinutes(end)-timeMinutes(start);
 if(!enterpriseManagers.includes(role)||!campus||!validCalendarDay(day)||!Number.isFinite(minutes)||minutes<15||minutes>120||!Number.isSafeInteger(requested)||requested<1)return null;
 const local=rows.filter(r=>r.campusId===campus||r.kind==='staff'&&r.campusIds?.includes(campus));
 const overlaps=(r:any)=>r.start<end&&r.end>start;
 if(local.some(r=>r.kind==='closures'&&r.status==='Confirmed'&&r.startDate<=day&&day<=r.endDate))return {teachers:0,vehicles:0,slots:0,minutes:0,shortfall:requested};
 const reserved=new Set(publishedRotationDays(local).filter(d=>d.date===day&&
  (d.fullDay?.length&&(overlaps({start:'07:00',end:'11:00'})||overlaps({start:'12:00',end:'16:00'}))||
   d.blocks?.some((b:any)=>b.studentIds?.length&&overlaps(b)))).flatMap(d=>d.coverage||[]));
 const exams=local.filter(r=>r.kind==='test-bookings'&&r.date===day&&!['Cancelled','Completed','Complete'].includes(r.status)&&(!r.start||!r.end||overlaps(r)));
 const teachers=local.filter(r=>r.kind==='staff'&&r.accessRole==='Instructor'&&!reserved.has(r.id)&&!exams.some(e=>[e.instructorId,e.employeeId].includes(r.id))&&
  !assignmentSlotIssue(local,campus,r.id,day,start,end)&&!instructorCredentialWarnings(local,r.id,campus,day).length);
 const busy=new Set(local.filter(r=>r.kind==='training-assignments'&&r.date===day&&r.status!=='Cancelled'&&overlaps(r)).map(r=>r.unitId));
 const fleet=local.filter(r=>r.kind==='fleet'&&r.status==='Ready'&&!busy.has(r.id)&&!exams.some(e=>[e.unitId,e.vehicleId].includes(r.id))&&!unresolvedVehicleDefects(local,r.id).length);
 const slots=Math.min(teachers.length,fleet.length);
 return {teachers:teachers.length,vehicles:fleet.length,slots,minutes:slots*minutes,shortfall:Math.max(0,requested-slots)};
}

export function capacitySeries(rows:R[],role:string,campus:string,day:string,start:string,end:string,requested:number,days:number,weekdays:boolean){
 if(!enterpriseManagers.includes(role)||!validCalendarDay(day)||!Number.isSafeInteger(days)||days<1||days>31||requested>10000)return null;
 const duration=timeMinutes(end)-timeMinutes(start);
 if(!Number.isInteger(duration)||duration<15||duration>960||duration>120&&duration%15)return null;
 const clock=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const first=Date.parse(day+'T12:00:00Z');
 const projections=[];
 for(let offset=0;offset<days;offset++){
  const date=new Date(first+offset*86400000);
  if(weekdays&&[0,6].includes(date.getUTCDay()))continue;
  const dateKey=date.toISOString().slice(0,10);
  const step=duration<=120?duration:15;
  let peak=0,teachers=0,vehicles=0,minutes=0,coveredMinutes=0,missingTeachers=0,missingVehicles=0;
  for(let at=timeMinutes(start);at<timeMinutes(end);at+=step){
   const block=capacityWindow(rows,role,campus,dateKey,clock(at),clock(at+step),requested);
   if(!block)return null;
   peak=Math.max(peak,block.slots);teachers+=block.teachers*step; vehicles+=block.vehicles*step;
   minutes+=block.minutes;coveredMinutes+=Math.min(requested,block.slots)*step;
   missingTeachers=Math.max(missingTeachers,requested-block.teachers);
   missingVehicles=Math.max(missingVehicles,requested-block.vehicles);
  }
  const slots=minutes/duration,covered=coveredMinutes/duration,shortfall=requested-covered;
  const result={peak,coveredMinutes,requested:duration*requested,teachers:teachers/duration,vehicles:vehicles/duration,slots,shortfall,minutes,truckMinutes:vehicles,instructorMinutes:teachers,missingTeachers,missingVehicles};
  const closed=rows.some(r=>r.campusId===campus&&r.kind==='closures'&&r.status==='Confirmed'&&r.startDate<=dateKey&&dateKey<=r.endDate);
  const constraint=closed?'Campus closed':!shortfall?'Within estimate':teachers===vehicles?'Staff and fleet':teachers<vehicles?'Instructor coverage':'Vehicle availability';
  projections.push({...result,day:dateKey,constraint,covered});
 }
 if(!projections.length)return null;
 const requestedMinutes=duration*requested*projections.length;
 const coveredMinutes=duration*projections.reduce((sum,r)=>sum+r.covered,0);
 return {projections,requestedMinutes,coveredMinutes,gapMinutes:requestedMinutes-coveredMinutes};
}

// Same-day alternatives preserve the selected student, instructor, unit and phase.
// The planner returns time labels only and never persists assignments.
export function alternativeTimes(rows:R[],role:string,campus:string,id:string,today:string,now:string){
 if(!campus||!['Owner','Campus manager'].includes(role)||!validCalendarDay(today)||!Number.isFinite(timeMinutes(now)))return [];
 const lesson=rows.find(r=>r.kind==='training-assignments'&&r.id===id&&r.campusId===campus&&r.status==='Planned');
 if(!lesson||!validCalendarDay(lesson.date)||lesson.date<today||lesson.supplemental||timeMinutes(lesson.end)-timeMinutes(lesson.start)!==120)return [];
 const day=lesson.date;
 const student=rows.find(r=>r.kind==='students'&&r.id===lesson.studentId&&r.campusId===campus);
 if(!student||student.status!==lesson.phase||rows.some(r=>r.kind==='closures'&&r.campusId===campus&&r.status==='Confirmed'&&r.startDate<=day&&r.endDate>=day))return [];
 const groups=publishedRotationDays(rows).filter(r=>r.date===day);
 return ['07:00','09:00','12:00','14:00'].filter(start=>{
  if(start===lesson.start||day===today&&start<=now)return false;
  const end=String(Number(start.slice(0,2))+2).padStart(2,'0')+':00';
  const candidate={...lesson,start,end};
  if(assignmentSlotIssue(rows,campus,lesson.employeeId,day,start,end,id)||validateTrainingDispatch(candidate)||dispatchRecordProblem(candidate,rows,role,today))return false;
  const overlaps=(r:R)=>!r.start||!r.end||r.start<end&&r.end>start;
  if(rows.some(r=>['test-bookings','appointments'].includes(r.kind)&&r.date===day&&!['Cancelled','Complete'].includes(r.status)&&overlaps(r)&&
   (r.studentId===lesson.studentId||r.employeeId===lesson.employeeId||r.instructorId===lesson.employeeId||!!lesson.unitId&&r.unitId===lesson.unitId)))return false;
  return !groups.some(g=>g.fullDay?.includes(lesson.studentId)||g.blocks?.some((b:R)=>overlaps(b)&&b.studentIds?.includes(lesson.studentId))||
   g.coverage?.includes(lesson.employeeId)&&(g.fullDay?.length||g.blocks?.some((b:R)=>b.studentIds?.length&&overlaps(b))));
 });
}

export function fieldDemand(rows:R[],campus:string,first:string,last:string){
 let yard=0,road=0,observation=0,active=0,returning=0,unknown=0,additional=0;
 const models=new Set<string>();
 const queue:{name:string;hours:number}[]=[];
 for(const s of rows.filter(s=>s.kind==='students'&&s.campusId===campus&&s.status!=='Enrollment pending'&&(!s.startDate||s.startDate<=last))){
  const life=studentLifecycle(s,rows);
  if(life.paused)continue;
  if(life.graduated){
   const bookings=rows.filter(a=>a.kind==='training-assignments'&&a.campusId===campus&&a.studentId===s.id&&a.supplemental&&a.status==='Confirmed'&&a.date>=first&&a.date<=last);
   if(bookings.length)returning++;
   for(const a of bookings){const m=timeMinutes(a.end)-timeMinutes(a.start);if(m>0)additional+=m/60}
   continue;
  }
  active++;
  const plan=categoryPlan(s,rows,campus);
  if(!plan){unknown++;continue}
  const target=(label:string)=>plan.categories.find(x=>x.label===label)?.required||0;
  models.add(JSON.stringify([target('Yard'),target('Road driving'),target('Road observation')]));
  const left=(name:string)=>plan.categories.find(x=>x.label===name)?.remaining||0;
  const y=left('Yard'),d=left('Road driving')+left('Road and track'),o=left('Road observation');
  yard+=y;road+=d;observation+=o;
  if((s.status==='Road'||s.status==='Yard')&&y+d>0)queue.push({name:s.name,hours:y+d});
 }
 const model=models.size===1&&!unknown?JSON.parse([...models][0]):null;
 return {model,yard,road,observation,active,returning,additional,unknown,queue:queue.sort((a,b)=>b.hours-a.hours)};
}
