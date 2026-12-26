import type {RecordData as R} from './training.ts';
import {assignmentSlotIssue} from './intelligence-actions.ts';
import {instructorCredentialWarnings} from './staff-credentials.ts';
import {unresolvedVehicleDefects} from './training-dispatch.ts';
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
 const teachers=local.filter(r=>r.kind==='staff'&&r.accessRole==='Instructor'&&!reserved.has(r.id)&&
  !assignmentSlotIssue(local,campus,r.id,day,start,end)&&!instructorCredentialWarnings(local,r.id,campus,day).length);
 const busy=new Set(local.filter(r=>r.kind==='training-assignments'&&r.date===day&&r.status!=='Cancelled'&&overlaps(r)).map(r=>r.unitId));
 const fleet=local.filter(r=>r.kind==='fleet'&&r.status==='Ready'&&!busy.has(r.id)&&!unresolvedVehicleDefects(local,r.id).length);
 const slots=Math.min(teachers.length,fleet.length);
 return {teachers:teachers.length,vehicles:fleet.length,slots,minutes:slots*minutes,shortfall:Math.max(0,requested-slots)};
}

export function capacitySeries(rows:R[],role:string,campus:string,day:string,start:string,end:string,requested:number,days:number,weekdays:boolean){
 if(!enterpriseManagers.includes(role)||!validCalendarDay(day)||!Number.isSafeInteger(days)||days<1||days>31||requested>10000)return null;
 const first=Date.parse(day+'T12:00:00Z');
 const projections=[];
 for(let offset=0;offset<days;offset++){
  const date=new Date(first+offset*86400000);
  if(weekdays&&[0,6].includes(date.getUTCDay()))continue;
  const dateKey=date.toISOString().slice(0,10);
  const result=capacityWindow(rows,role,campus,dateKey,start,end,requested);
  if(!result)return null;
  const {teachers,vehicles,shortfall,slots}=result;
  const closed=rows.some(r=>r.campusId===campus&&r.kind==='closures'&&r.status==='Confirmed'&&r.startDate<=dateKey&&dateKey<=r.endDate);
  const constraint=closed?'Campus closed':!shortfall?'Within estimate':teachers===vehicles?'Staff and fleet':teachers<vehicles?'Instructor coverage':'Vehicle availability';
  projections.push({...result,day:dateKey,constraint,covered:Math.min(requested,slots)});
 }
 if(!projections.length)return null;
 const duration=timeMinutes(end)-timeMinutes(start);
 const requestedMinutes=duration*requested*projections.length;
 const coveredMinutes=duration*projections.reduce((sum,r)=>sum+r.covered,0);
 return {projections,requestedMinutes,coveredMinutes,gapMinutes:requestedMinutes-coveredMinutes};
}
