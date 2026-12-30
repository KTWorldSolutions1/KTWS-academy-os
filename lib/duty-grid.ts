/** Presentation of recorded school activity on a conventional four-line, 24-hour log.
 * Gaps, overlapping claims and unsited breaks do not establish a duty status.
 * This is not a regulatory ELD or a complete driver record. */
import {activeSessions,type RecordData as R} from './training.ts';
import {fieldClock,fieldZone} from './field-time.ts';
import {attendanceWeek} from './attendance.ts';
import {dutyKind,dutyWindows} from './student-duty-log.ts';
import {fullDayWindows,studentGroupWindows} from './group-plan.ts';
export const dutyLabels=['Off Duty','Sleeper Berth','Driving','On Duty (Not Driving)'] as const;
export type DutySpan={start:number;end:number;lane:number};
export type DutyGrid={spans:DutySpan[];minutes:number[];unknown:number;issues:number;blank?:boolean;yardMinutes?:number};
export type YardDutySpan=DutySpan&{id:string;activity:string;mode:string;unitId?:string;notes?:string;employeeId?:string};
function minute(value:unknown,end=false){
 if(end&&value==='24:00')return 1440;
 if(typeof value!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))return -1;
 return Number(value.slice(0,2))*60+Number(value.slice(3));
}
export function dutyGrid(rows:any[],blank=false,rest:DutySpan[]=[],yard:YardDutySpan[]=[]):DutyGrid{
 const slots=Array<number>(1440).fill(-1);
 const genericYard=Array<boolean>(1440).fill(false),yardSeen=Array<boolean>(1440).fill(false);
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
   if(slots[i]!==-1){slots[i]=-2;genericYard[i]=false;conflict=true;}
   else {slots[i]=fullyTimed?lane:-2;genericYard[i]=lane===3&&row.phase==='Yard'&&row.mode==='Instruction';}
  }
  if(conflict)issues++;
 }
 // Completed yard turns are precise activity evidence, not additional credited attendance.
 // Only refine broad yard instruction; contradictory explicit statuses remain unknown.
 for(const span of yard){
  if(![2,3].includes(span.lane)||!Number.isInteger(span.start)||!Number.isInteger(span.end)||span.start<0||span.end>1440||span.end<=span.start)continue;
  let conflict=false;
  for(let i=span.start;i<span.end;i++){
   if(yardSeen[i]||(slots[i]===-2||slots[i]>=0&&slots[i]!==span.lane)&&!genericYard[i]){slots[i]=-2;conflict=true;}
   else slots[i]=span.lane;
   genericYard[i]=false;yardSeen[i]=true;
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
 return {spans,minutes,unknown:1440-minutes.reduce((a,b)=>a+b,0),issues,blank,yardMinutes:yardSeen.reduce((n,v,i)=>n+(v&&slots[i]>=0?1:0),0)};
}
export function dutyDuration(minutes:number){return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0');}
/** Schedule preview only: never used in recorded or printed actual totals. */
export function plannedDutySpans(windows:any[]):DutySpan[]{
 return windows.flatMap(w=>{const start=minute(w.start),end=minute(w.end,true);return start>=0&&end>start?[{start,end,lane:String(w.activity).startsWith('Lunch')?0:3}]:[];});
}
/** Complete operational timers only. Minute-resolution graph uses whole elapsed minutes.
 * Queued, active, cancelled or cross-date windows are never inferred. */
export function yardDutySpans(student:R,records:R[],day:string):YardDutySpan[]{
 const zone=fieldZone(records,student.campusId);
 return records.filter(r=>r.kind==='yard-turns'&&r.status==='Completed'&&r.studentId===student.id&&r.campusId===student.campusId&&r.date===day&&['Driving','Observing','Pre-trip'].includes(r.mode)).flatMap(r=>{
  const a=Date.parse(r.startedAt),b=Date.parse(r.endedAt);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b-a>12*3600000)return [];
  const from=fieldClock(new Date(Math.ceil(a/60000)*60000).toISOString(),zone),to=fieldClock(new Date(Math.floor(b/60000)*60000).toISOString(),zone);
  const start=minute(from.time.slice(0,5)),end=minute(to.time.slice(0,5),true);
  if(from.date!==day||to.date!==day||start<0||end<=start||end-start!==Math.floor(b/60000)-Math.ceil(a/60000))return [];
  return [{start,end,lane:r.mode==='Driving'?2:3,id:r.id,activity:r.activity,mode:r.mode,unitId:r.unitId,employeeId:r.employeeId,notes:r.notes}];
 }).sort((a,b)=>a.start-b.start);
}
export function dutyScheduleGuide(student:R,records:R[],day:string):DutySpan[]{
 if(!attendanceWeek(day).length||student.startDate&&day<student.startDate||records.some(r=>r.kind==='closures'&&r.status==='Confirmed'&&r.campusId===student.campusId&&r.startDate<=day&&day<=r.endDate))return [];
 const rows=activeSessions(student).filter(r=>r.date===day);
 const check=records.find(r=>r.kind===dutyKind&&r.studentId===student.id&&r.date===day&&r.campusId===student.campusId);
 if(rows.some(r=>['Absent','Excused'].includes(r.attendance))&&!rows.some(r=>['Present','Late','Left early'].includes(r.attendance)))return [];
 if(check?.status==='Present')return plannedDutySpans(check.windows||[]);
 const published=studentGroupWindows(student,records,day).filter(w=>w.date===day);
 if(published.length)return plannedDutySpans(dutyWindows(student,records,day));
 // The normal weekday timetable is a guide for attended days with missing clocks,
 // including historical graduates. Never create an attendance or an off-duty assertion.
 const dow=new Date(day+'T12:00:00Z').getUTCDay();
 if(dow===0||dow===6||!rows.some(r=>['Present','Late','Left early'].includes(r.attendance)&&Number(r.hours)>0))return [];
 const [am,pm]=fullDayWindows(records,student.campusId,day);
 return plannedDutySpans([{start:am[0],end:am[1],activity:'On duty (scheduled)'},{start:am[1],end:pm[0],activity:'Lunch / off duty'},{start:pm[0],end:pm[1],activity:'On duty (scheduled)'}]);
}
/** Display schedule only where no actual solid status was recorded. */
export function unrecordedSchedule(planned:DutySpan[],actual:DutySpan[]):DutySpan[]{
 const slots=Array<number>(1440).fill(-1);
 for(const s of planned)for(let i=s.start;i<s.end;i++)slots[i]=s.lane;
 for(const s of actual)for(let i=s.start;i<s.end;i++)slots[i]=-1;
 const out:DutySpan[]=[];
 for(let start=0;start<1440;){const lane=slots[start];let end=start+1;while(end<1440&&slots[end]===lane)end++;if(lane>=0)out.push({start,end,lane});start=end;}
 return out;
}
export function dutyTransitions(spans:DutySpan[]){
 return spans.slice(1).flatMap((span,i)=>{const prior=spans[i];return prior.end===span.start&&prior.lane!==span.lane?[{minute:span.start,from:prior.lane,to:span.lane}]:[];});
}

/** A continuous 24-hour presentation. The separate rail for missing status is
 * not a fifth duty category and cannot add off-duty or instructional credit. */
export type TimelineSource='recorded'|'plan'|'unknown';
export type TimelineSpan=DutySpan&{source:TimelineSource};
export function dutyTimeline(grid:DutyGrid,planned:DutySpan[]=[]):TimelineSpan[]{
 if(grid.blank)return [];
 const slots=Array.from({length:1440},()=>({lane:-1,source:'unknown' as TimelineSource}));
 const apply=(spans:DutySpan[],source:TimelineSource)=>{for(const s of spans){
  if(![0,1,2,3].includes(s.lane)||!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<0||s.end>1440||s.end<=s.start)continue;
  for(let i=s.start;i<s.end;i++)slots[i]={lane:s.lane,source};
 }};
 apply(planned,'plan');apply(grid.spans,'recorded');
 const trace:TimelineSpan[]=[];
 for(let start=0;start<1440;){const {lane,source}=slots[start];let end=start+1;
  while(end<1440&&slots[end].lane===lane&&slots[end].source===source)end++;
  trace.push({start,end,lane,source});start=end;
 }
 return trace;
}
export function timelineTransitions(spans:TimelineSpan[]){
 return spans.slice(1).flatMap((s,i)=>{const prior=spans[i];if(prior.end!==s.start||prior.lane===s.lane)return [];
  const source:TimelineSource=prior.source==='unknown'||s.source==='unknown'?'unknown':prior.source==='plan'||s.source==='plan'?'plan':'recorded';
  return [{minute:s.start,from:prior.lane,to:s.lane,source}];
 });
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
 if(rows.some((x:any)=>yardDutySpans(student,records,r.date).some(t=>minute(x.start)<t.end&&t.start<minute(x.end,true))))throw Error('Rest overlaps a completed yard activity. Review its original times first.');
 return {id:r.id,kind:dutyRestKind,name:'Reviewed non-training duty status',status:'Reviewed',studentId:r.studentId,campusId:r.campusId,date:r.date,intervals:rows,reference,reviewedAt:now,reviewedBy:actor,revision:r.revision};
}
