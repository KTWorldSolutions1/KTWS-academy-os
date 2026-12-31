import {activeSessions,type RecordData} from './training.ts';
export const attendanceLocations=['Classroom','Yard','Road','All students'] as const;
export function attendanceRoster(students:RecordData[],location:string,scheduledStudentIds:ReadonlySet<string>=new Set()){return students.filter(s=>{
 if(s.kind!=='students'||s.academicStatus==='Withdrawn'||s.status==='Enrollment pending')return false;
 const legacyHold=['On hold','On Hold'].includes(s.status);
 const held=s.holdStatus?s.holdStatus==='On Hold':legacyHold;
 const inactive=s.operationalStatus?['Inactive','Suspended'].includes(s.operationalStatus):['Withdrawn','Suspended'].includes(s.status);
 if(held||inactive)return false;
 const scheduled=scheduledStudentIds.has(s.id);
 const graduate=s.academicStatus?s.academicStatus==='Graduated':s.status==='Graduated';
 if(graduate&&(!scheduled||s.supplementalTrainingEligible===false))return false;
 return scheduled||location==='All students'||s.status===location||(location==='Classroom'&&['Enrolled','Waiting for permit'].includes(s.status));
});}
export function attendancePhase(student:RecordData,location:string,override?:string){return override|| (location==='All students'?(['Classroom','Yard','Road'].includes(student.status)?student.status:['Enrolled','Waiting for permit'].includes(student.status)?'Classroom':''):location);}

/** Daily attendance must be explicitly marked; a blank is never an absence. */
export function attendanceForDay(student:RecordData,day:string,phase?:string){
 const active=activeSessions(student).filter((s:any)=>s.date===day&&(!phase||s.phase===phase));
 return active.length?active.at(-1).attendance:'Not recorded';
}
/** Observation is tracked separately from time operating the vehicle. */
function documentedNight(s:any){
 const hours=Number(s.nightDrivingHours);
 return s.phase==='Road'&&s.mode==='Student driving'&&s.studentOperatedVehicle===true&&
  Number.isFinite(hours)&&hours>0&&hours<=12&&hours<=Number(s.hours)&&typeof s.nightDrivingEvidence==='string'&&s.nightDrivingEvidence.trim().length>=10?hours:0;
}
export function drivingTimeSummary(student:RecordData){
 const active=activeSessions(student).filter((s:any)=>s.phase==='Road'&&['Present','Late','Left early'].includes(s.attendance));
 return {studentDrivingHours:active.filter((s:any)=>s.mode==='Student driving'&&s.studentOperatedVehicle===true).reduce((n:number,s:any)=>n+Number(s.hours||0),0),nightDrivingHours:roundHours(active.reduce((n:number,s:any)=>n+documentedNight(s),0)),observationHours:active.filter((s:any)=>s.mode==='Observation').reduce((n:number,s:any)=>n+Number(s.hours||0),0),unclassifiedRoadHours:active.filter((s:any)=>s.mode!=='Observation'&&!(s.mode==='Student driving'&&s.studentOperatedVehicle===true)).reduce((n:number,s:any)=>n+Number(s.hours||0),0)};
}

/** Monday through Sunday, independent of the workstation's UTC offset. */
export function attendanceWeek(day:string){
 const date=new Date(day+'T12:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)return [];
 const monday=date.getTime()-((date.getUTCDay()+6)%7)*86400000;
 return Array.from({length:7},(_,i)=>new Date(monday+i*86400000).toISOString().slice(0,10));
}
const attended=(row:any)=>['Present','Late','Left early'].includes(row.attendance);
const roundHours=(n:number)=>Math.round(n*100)/100;
export function attendanceTotals(student:RecordData,dates?:string[]){
 const rows=activeSessions(student).filter((x:any)=>!dates||dates.includes(x.date));
 const credited=rows.filter(attended);
 const sum=(check:(r:any)=>boolean)=>roundHours(credited.filter(check).reduce((n:number,r:any)=>n+Number(r.hours),0));
 const missed=rows.filter((r:any)=>['Absent','Excused','Late','Left early'].includes(r.attendance));
 const driving=(r:any)=>r.mode==='Student driving'&&r.studentOperatedVehicle===true&&r.phase!=='Classroom';
 const yard=(r:any)=>r.phase==='Yard'&&r.mode!=='Observation';
 return {
  rows,attendance:sum(()=>true),
  classroom:sum(r=>r.phase==='Classroom'&&r.mode!=='Observation'),
  preTrip:sum(r=>yard(r)&&r.skill==='Pre-trip inspection'),
  range:sum(r=>yard(r)&&r.skill!=='Pre-trip inspection'),
  road:sum(r=>r.phase==='Road'&&driving(r)),
  roadUnclassified:sum(r=>r.phase==='Road'&&r.mode!=='Observation'&&!driving(r)),
  other:sum(r=>r.skill==='Other approved activity'&&r.mode==='Instruction'),
  observation:sum(r=>r.mode==='Observation'),
  driving:sum(driving),
  night:roundHours(credited.reduce((n:number,r:any)=>n+documentedNight(r),0)),
  absences:new Set(rows.filter((r:any)=>r.attendance==='Absent').map((r:any)=>r.date)).size,
  missed:roundHours(missed.reduce((n:number,r:any)=>n+Number(r.missedHours||0),0)),
  missing:missed.filter((r:any)=>r.missedHours==null).length
 };
}

export function attendanceCSV(students:RecordData[],dates:string[]){
 const fields=['Campus ID','Student ID','Student','Date','Status','Phase','Skill','Mode','Hours','Driving hours','Night hours within driving','Missed hours','Instructor','Record ID','Replaces'];
 const cell=(v:unknown)=>{
  const text=String(v??'').replace(/[\r\n\t]/g,' ');
  return '"'+(/^\s*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
 };
 const lines=students.flatMap(s=>attendanceTotals(s,dates).rows.map((row:any)=>{
  const totals=attendanceTotals({...s,sessions:[row]});
  return [s.campusId,s.id,s.name,row.date,row.attendance,row.phase,row.skill,row.mode,totals.attendance,totals.driving,totals.night,row.missedHours,row.instructor,row.id,row.correctionOf].map(cell).join(',');
 }));
 return [fields.join(','),...lines].join('\r\n');
}

/** Check only newly submitted evidence. Legacy rows are never rewritten. */
export function attendanceChangeProblem(student:RecordData,prior:RecordData|undefined,lastDay:string){
 const previous=prior?.sessions||[];
 const added=(student.sessions||[]).slice(previous.length);
 if(!added.length)return null;
 if((student.holdStatus==='On Hold'||(!student.holdStatus&&['Suspended','On hold','On Hold'].includes(student.status)))&&added.some(x=>!x.correctionOf&&!(x.historicalAllocation&&x.historicalReplacementOf&&added.some(v=>v.attendance==='Voided'&&v.correctionOf===x.historicalReplacementOf))&&attended(x)))return 'Resolve the enrollment hold before recording new training.';
 if((student.status==='Enrollment pending'||prior?.status==='Enrollment pending')&&added.some(attended))return 'Confirm enrollment before recording attended hours.';
 const ids=new Set(previous.map((r:any)=>r.id).filter(Boolean));
 const current=new Map(activeSessions(prior||{...student,sessions:[]}).filter((r:any)=>r.id).map((r:any)=>[r.id,r] as const));
 const dates=new Set<string>();
 for(const row of added){
  if(!row.id||ids.has(row.id))return 'Each new attendance record must have a unique ID.';
  ids.add(row.id);
  if(!attendanceWeek(row.date).length||row.date>lastDay)return 'Use an actual attendance date through today.';
  dates.add(row.date);
  if(row.correctionOf){
   const source=current.get(row.correctionOf) as any;
   if(!source||source.date!==row.date||source.phase!==row.phase||!String(row.correctionReason||'').trim())return 'Choose an active entry for the same date and phase and give a correction reason.';
   current.delete(row.correctionOf);
  }
  if(row.missedHours!=null&&(!['Absent','Excused','Late','Left early'].includes(row.attendance)||!Number.isFinite(row.missedHours)||row.missedHours<0||row.missedHours>24||!row.notes?.trim()))return 'Missed hours require a documented exception and supporting notes.';
  if(!attended(row))continue;
  if(row.skill==='Other approved activity'&&(row.mode!=='Instruction'||!row.notes?.trim()))return 'Document the approved activity and its curriculum reference in instructor notes.';
  if(row.mode==='Student driving'&&(!row.studentOperatedVehicle||row.phase==='Classroom'))return 'Driving time requires explicit student operation outside the classroom.';
  if(!Number.isFinite(Number(row.hours))||Number(row.hours)<=0)return 'Enter positive attended hours.';
  if(row.start||row.end){
   const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
   if(!clock.test(row.start)||!clock.test(row.end)||!Number.isFinite(Number(row.breakMinutes??0))||Number(row.breakMinutes??0)<0)return 'Check actual start, end and break times.';
  }else if(!row.reconciliationSource?.trim()||row.reconciliationSource.trim().length<20||row.phase==='Road'||row.studentOperatedVehicle||row.mode==='Student driving'){
   return 'Untimed totals require classroom or yard evidence. Record actual driving with start and end times.';
  }
 }
 const active=activeSessions(student);
 for(const date of dates){
  const rows=active.filter((r:any)=>r.date===date&&attended(r));
  if(!rows.some((r:any)=>added.includes(r)))continue;
  if(rows.some((r:any)=>!r.start||!r.end)&&rows.length>1){
   // Reconciliation can split one documented yard total into instruction and observation.
   const split=rows.length===2&&rows.every((r:any)=>added.includes(r)&&!r.start&&!r.end&&r.phase==='Yard'&&r.reconciliationSource===rows[0].reconciliationSource)&&
    rows.some((r:any)=>r.mode==='Instruction')&&rows.some((r:any)=>r.mode==='Observation')&&Number(rows[0].hours)+Number(rows[1].hours)<=12;
   if(!split)return 'An untimed total cannot be combined with another entry on '+date+'. Review the original records first.';
  }
 }
 return null;
}
