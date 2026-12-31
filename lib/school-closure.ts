import type {RecordData as R} from './training.ts';

export const campusClosedFor=(records:R[],campusId:string,date:string)=>!!campusId&&records.some(r=>
 r.kind==='closures'&&r.status==='Confirmed'&&r.campusId===campusId&&
 typeof r.startDate==='string'&&typeof r.endDate==='string'&&r.startDate<=date&&date<=r.endDate);

/** Prevent ordinary attendance/training evidence from accruing on a closure.
 * Audited, management-confirmed historical allocations and void corrections are
 * allowed so verified past evidence can be reconciled without rewriting it. */
export function closureTrainingEntryProblem(student:R,prior:R|undefined,records:R[]){
 const additions=(student.sessions||[]).slice(prior?.sessions?.length||0);
 const blocked=additions.some((entry:any)=>entry.attendance!=='Voided'&&!entry.historicalAllocation&&campusClosedFor(records,student.campusId,String(entry.date||'')));
 return blocked?'Campus Closed — Non-Instructional. New attendance and instructional hours cannot be recorded for this date.':null;
}

const closureCampus=(r:R,records:R[])=>{
 if(r.campusId)return r.campusId;
 const student=records.find(x=>x.kind==='students'&&x.id===(r.studentId||r.personId));
 return student?.campusId||'';
};
const dmvBooking=(r:R)=>r.kind==='test-bookings'&&['CDL skills test','Skills retest'].includes(String(r.testType||''));

/** Prepare idempotent schedule-only closure changes. Completed training and DMV
 * bookings are never cancelled; DMV bookings receive a management-review flag. */
export function closureScheduleChanges(closure:R,records:R[],actor:string,at:string){
 if(closure.kind!=='closures'||closure.status!=='Confirmed')return [] as R[];
 const inRange=(r:R)=>closureCampus(r,records)===closure.campusId&&typeof r.date==='string'&&r.date>=closure.startDate&&r.date<=closure.endDate;
 const updates:R[]=[];
 for(const row of records){
  if(!inRange(row))continue;
  if(row.kind==='schedules'&&['Scheduled','Planned','Confirmed'].includes(row.status)||row.kind==='training-assignments'&&['Planned','Confirmed','Scheduled'].includes(row.status)){
   if(row.closureId===closure.id&&row.status==='Cancelled')continue;
   updates.push({...row,status:'Cancelled',closureId:closure.id,cancellationReason:'Campus closure: '+closure.name,cancelledAt:at,cancelledBy:actor});
  }else if(dmvBooking(row)&&row.status==='Scheduled'){
   const reviews=Array.isArray(row.closureReviews)?row.closureReviews:[];
   if(reviews.some((x:any)=>x.closureId===closure.id))continue;
   updates.push({...row,closureReviews:[...reviews,{closureId:closure.id,closureName:closure.name,status:'Management review required',flaggedAt:at,flaggedBy:actor}]});
  }
 }
 return updates;
}
