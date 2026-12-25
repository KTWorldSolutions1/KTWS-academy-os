import {activeSessions,type RecordData as R} from './training.ts';

export const decemberPlan=['14','15','16','17','18','21','22','23','24','25','28'].map(day=>({
 date:'2026-12-'+day,phase:day<'21'?'Classroom':'Yard',hours:['24','25'].includes(day)?0:8,
 provisionalClosure:['24','25'].includes(day)
}));
type Day={date:string;hours:number;phase?:string;provisionalClosure?:boolean;makeup?:boolean;supplemental?:boolean};
type Options={asOf:string;days:Day[];closures?:R[];verifiedIds:Set<string>;target?:number;revisedCohort?:string;
 actualStart?:string;withdrawal?:string;graduation?:string;permitReady?:boolean;approvedAbsences?:string[]};
export function reconcile(student:R,o:Options){
 const issues=new Set<string>(), seen=new Set<string>();
 const closed=(d:string)=>o.days.some(x=>x.date===d&&x.provisionalClosure)||
  o.closures?.some(x=>x.kind==='closures'&&x.campusId===student.campusId&&x.status==='Confirmed'&&x.startDate<=d&&x.endDate>=d);
 const enrollment=student.startDate;
 const actualStart=o.actualStart||student.actualStart;
 const cutoff=o.withdrawal||student.withdrawalDate;
 const graduation=o.graduation||student.graduationDate;
 const inactive=['Withdrawn','Graduated'].includes(student.status);
 const available=(date:string)=>!(enrollment&&date<enrollment||actualStart&&date<actualStart||cutoff&&date>=cutoff||closed(date));
 const totals={scheduled:0,attended:0,verified:0,classroom:0,yard:0,road:0,driving:0,observation:0,supplemental:0,makeup:0,beforeTransfer:0,afterTransfer:0};
 const attended=new Map<string,number>(), intervals=new Map<string,any[]>();
 const sessions=activeSessions(student).filter((x:any)=>x.date<=o.asOf&&['Present','Late','Left early'].includes(x.attendance));
 for(const x of sessions){
  const list=intervals.get(x.date)||[];list.push(x);intervals.set(x.date,list);
 }
 for(const x of sessions){
  const h=Number(x.hours);
  if(!x.id||seen.has(x.id)||!Number.isFinite(h)||h<=0||h>24||!['Classroom','Road','Yard'].includes(x.phase)){
   issues.add('Invalid or duplicate attendance: '+x.date);continue;
  }
  seen.add(x.id);
  if(!available(x.date)||intervals.get(x.date)!.some(y=>y!==x&&(!x.start||!y.start||!x.end||!y.end||x.start<y.end&&y.start<x.end))){
   issues.add('Review conflicting attendance: '+x.date);continue;
  }
  attended.set(x.date,(attended.get(x.date)||0)+h);
  totals.attended+=h;
  if(o.revisedCohort)totals[x.date<o.revisedCohort?'beforeTransfer':'afterTransfer']+=h;
  if(x.mode==='Observation')totals.observation+=h;
  if(x.phase!=='Classroom'&&x.mode==='Student driving'&&x.studentOperatedVehicle===true)totals.driving+=h;
  if(x.makeup)totals.makeup+=h;
  if(x.supplemental||graduation&&x.date>graduation){totals.supplemental+=h;continue;}
  if(x.phase==='Classroom')totals.classroom+=h;
  if(x.phase==='Yard')totals.yard+=h;
  if(x.phase==='Road')totals.road+=h;
  // Evidence IDs must come from independent review, never the student payload or the calendar.
  if(o.verifiedIds.has(x.id))totals.verified+=h;
 }
 const remaining=o.target&&o.target>0?Math.max(0,o.target-totals.verified):null;
 let needed=remaining,projected:string|null=null;
 const dates=new Set<string>();
 for(const d of [...o.days].sort((a,b)=>a.date.localeCompare(b.date))){
  if(dates.has(d.date)){issues.add('Duplicate schedule day: '+d.date);continue;}
  dates.add(d.date);
  if(d.provisionalClosure&&!o.closures?.some(c=>c.kind==='closures'&&c.campusId===student.campusId&&c.status==='Confirmed'&&c.startDate<=d.date&&c.endDate>=d.date))issues.add('Confirm closure: '+d.date);
  if(!available(d.date)||d.supplemental||graduation&&d.date>graduation||!(d.hours>0&&d.hours<=24))continue;
  if(d.date<=o.asOf){
   totals.scheduled+=d.hours;
   if((attended.get(d.date)||0)<d.hours)issues.add((o.approvedAbsences?.includes(d.date)?'Excused, review makeup: ':'Check attendance: ')+d.date);
  }else if(!inactive&&needed&&needed>0&&!o.approvedAbsences?.includes(d.date)&&
   (!o.revisedCohort||d.date>=o.revisedCohort||d.makeup)&&!(d.phase==='Road'&&o.permitReady!==true)){
   needed-=d.hours;if(needed<=0)projected=d.date;
  }
 }
 if(student.status==='Withdrawn'&&!cutoff)issues.add('Withdrawal date missing');
 return {...totals,remaining,projected,issues:[...issues],enrollment,actualStart,revisedCohort:o.revisedCohort};
}
