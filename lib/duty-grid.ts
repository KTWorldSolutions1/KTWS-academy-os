/** Presentation of recorded school activity on a conventional four-line, 24-hour log.
 * Gaps, overlapping claims and unsited breaks do not establish a duty status.
 * This is not a regulatory ELD or a complete driver record. */
import {activeSessions,type RecordData as R} from './training.ts';
import {fieldClock,fieldZone} from './field-time.ts';
import {attendanceWeek} from './attendance.ts';
export const dutyLabels=['Off Duty','Sleeper Berth','Driving','On Duty (Not Driving)'] as const;
export type DutySpan={start:number;end:number;lane:number};
export type DutyGrid={spans:DutySpan[];minutes:number[];unknown:number;issues:number;blank?:boolean};
function minute(value:unknown,end=false){
 if(end&&value==='24:00')return 1440;
 if(typeof value!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return -1;
 return Number(value.slice(0,2))*60+Number(value.slice(3));
}
export function dutyGrid(rows:any[],blank=false,rest:DutySpan[]=[]):DutyGrid{
 const slots=Array<number>(1440).fill(-1);
 let issues=0;
 for(const row of rows){
  if(!['Present','Late','Left early'].includes(row.attendance))continue;
  const start=minute(row.start),end=minute(row.end,true),hours=Number(row.hours);
  if(start<0||end<=start||!Number.isFinite(hours)||hours<=0){if(hours>0)issues++;continue;}
  const explicitDrive=row.mode==='Student driving'&&row.studentOperatedVehicle===true&&row.phase!=='Classroom';
  const explicitInstruction=row.mode==='Observation'||row.mode==='Instruction'&&row.phase!=='Road'||row.phase==='Classroom'&&row.mode!=='Student driving'&&!row.studentOperatedVehicle;
  // Range maneuver time without a mode and unclassified road time cannot locate the driver.
  const lane=explicitDrive?2:explicitInstruction&&!row.studentOperatedVehicle?3:-2;
  const fullyTimed=Number(row.breakMinutes||0)===0&&Math.abs(hours-(end-start)/60)<=.02;
  if(lane<0||!fullyTimed)issues++;
  let conflict=false;
  for(let i=start;i<end;i++){
   if(slots[i]!==-1){slots[i]=-2;conflict=true;}
   else slots[i]=fullyTimed?lane:-2;
  }
  if(conflict)issues++;
 }
 for(const span of rest){
  if(![0,1].includes(span.lane)||!Number.isInteger(span.start)||!Number.isInteger(span.end)||span.start<0||span.end>1440||span.end<=span.start)continue;
  let conflict=false;
  for(let i=span.start;i<span.end;i++){if(slots[i]!==-1){slots[i]=-2;conflict=true;}else slots[i]=span.lane;}
  if(conflict)issues++;
 }
 const spans:DutySpan[]=[],minutes=[0,0,0,0];
 for(let start=0;start<1440;){
  const lane=slots[start];let end=start+1;
  while(end<1440&&slots[end]===lane)end++;
  if(lane>=0){spans.push({start,end,lane});minutes[lane]+=end-start;}
  start=end;
 }
 return {spans,minutes,unknown:1440-minutes.reduce((a,b)=>a+b,0),issues,blank};
}
export function dutyDuration(minutes:number){return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0');}
/** Schedule preview only: never used in the recorded graph or printed totals. */
export function plannedDutySpans(windows:any[]):DutySpan[]{
 return windows.flatMap(w=>{const start=minute(w.start),end=minute(w.end,true);return start>=0&&end>start?[{start,end,lane:String(w.activity).startsWith('Lunch')?0:3}]:[];});
}
export function dutyTransitions(spans:DutySpan[]){
 return spans.slice(1).flatMap((span,i)=>{const prior=spans[i];return prior.end===span.start&&prior.lane!==span.lane?[{minute:span.start,from:prior.lane,to:span.lane}]:[];});
}

export const dutyRestKind='student-rest-days';
export const dutyRestId=(student:string,date:string)=>'rest:'+student+':'+date;
export function dutyRestRecord(student:R,records:R[],date:string){
 return records.find(r=>r.kind===dutyRestKind&&r.id===dutyRestId(student.id,date)&&r.campusId===student.campusId&&r.studentId===student.id&&r.date===date);
}
export function recordedRest(student:R,records:R[],date:string):DutySpan[]{
 const record=dutyRestRecord(student,records,date);
 return (record?.intervals||[]).map((v:any)=>({start:minute(v.start),end:minute(v.end,true),lane:v.status==='Off Duty'?0:v.status==='Sleeper Berth'?1:-1}));
}
/** Reviewed non-training status is a separate, audited record. Never awards credit. */
export function dutyRestChange(r:R,old:R|undefined,records:R[],role:string,actor:string,now:string):R{
 const student=records.find(s=>s.kind==='students'&&s.id===r.studentId&&s.campusId===r.campusId);
 if(!student||!r.campusId||!['Owner','Campus manager'].includes(role)||r.id!==dutyRestId(student.id,r.date)||old&&(old.campusId!==r.campusId||old.studentId!==r.studentId||old.date!==r.date||old.kind!==dutyRestKind))throw Error('Only management can review the selected student’s rest status.');
 const clock=fieldClock(now,fieldZone(records,r.campusId)),reference=String(r.reference||'').trim();
 if(!attendanceWeek(r.date).length||r.date>clock.date||student.startDate&&r.date<student.startDate||r.confirm!==true||reference.length<20||reference.length>2000||!Array.isArray(r.intervals)||r.intervals.length>24)throw Error('Confirm exact completed times and the original evidence. A reference of at least 20 characters is required.');
 const rows=r.intervals.map((x:any)=>{
  const start=minute(x?.start),end=minute(x?.end,true);
  if(!['Off Duty','Sleeper Berth'].includes(x?.status)||start<0||end<=start||r.date===clock.date&&end>minute(clock.time.slice(0,5)))throw Error('Enter completed off-duty or sleeper-berth intervals with valid times.');
  return {start:x.start,end:x.end,status:x.status};
 }).sort((a:any,b:any)=>a.start.localeCompare(b.start));
 if(rows.some((x:any,i:number)=>i>0&&rows[i-1].end>x.start))throw Error('Rest intervals overlap.');
 if(rows.some((x:any)=>activeSessions(student).some((s:any)=>s.date===r.date&&['Present','Late','Left early'].includes(s.attendance)&&s.start&&s.end&&s.start<x.end&&x.start<s.end)))throw Error('Rest overlaps a recorded training window. First split the training into its actual segments.');
 return {id:r.id,kind:dutyRestKind,name:'Reviewed non-training duty status',status:'Reviewed',studentId:r.studentId,campusId:r.campusId,date:r.date,intervals:rows,reference,reviewedAt:now,reviewedBy:actor,revision:r.revision};
}
