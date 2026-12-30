import {fieldClock,fieldZone} from './field-time.ts';
import {dutyKind} from './student-duty-log.ts';
import {activeSessions,duration,type RecordData as R} from './training.ts';
import {sourceAttendanceSummary} from './polischool-audit.ts';
import {attendanceWeek} from './attendance.ts';

export const historicalCategories=['Classroom','Pre-trip inspection','Range instruction','Range driving','Public road','Night driving','Road observation','Yard observation','Other approved activity'];
const attended=(x:any)=>['Present','Late','Left early'].includes(x.attendance);
export function intervalIssues(s:R,row:any,records:R[],roadParticipants:string[]=[]){
 const local=records.filter(r=>r.campusId===s.campusId),issues=new Set<string>();
 if(local.some(r=>r.kind==='closures'&&r.status==='Confirmed'&&r.startDate<=row.date&&r.endDate>=row.date))issues.add('Confirmed campus closure');
 const driving=row.mode==='Student driving'&&row.studentOperatedVehicle===true;
 const overlaps=(x:any)=>x.date===row.date&&x.start&&x.end&&x.start<row.end&&row.start<x.end;
 if(driving&&(!row.unitId||!row.start||!row.end))issues.add('Missing driving interval or vehicle');
 if(!row.start||!row.end)return [...issues];
 for(const other of local.filter(x=>x.kind==='students')){
  for(const x of activeSessions(other)){
   if(!attended(x)||!overlaps(x))continue;
   if(other.id===s.id){if(x.id!==row.id&&x.id!==row.correctionOf)issues.add('Student overlap');continue}
   if(!driving||x.mode!=='Student driving'||x.studentOperatedVehicle!==true)continue;
   if(row.unitId&&row.unitId===x.unitId)issues.add('Vehicle already in use');
   if(row.phase==='Road'||x.phase==='Road'){
    if((row.employeeId&&x.employeeId===row.employeeId)||row.instructor?.trim().toLowerCase()===x.instructor?.trim().toLowerCase())issues.add('Instructor driving conflict');
   }
  }
 }
 if(driving&&local.some(x=>['training-assignments','test-bookings'].includes(x.kind)&&x.studentId!==s.id&&!(x.kind==='training-assignments'&&roadParticipants.includes(x.studentId))&&x.status!=='Cancelled'&&overlaps(x)&&(x.unitId===row.unitId||row.phase==='Road'&&row.employeeId&&row.employeeId===x.employeeId)))issues.add('Reserved instructor or vehicle');
 return [...issues];
}
export function historicalEntry(s:R,records:R[],input:any,checkedIn=false){
 const source=sourceAttendanceSummary(s,records),ref=String(input.source||'').trim(),date=input.date,skill=input.skill;
 const original=input.replaceId?activeSessions(s).find((x:any)=>x.id===input.replaceId):undefined;
 if(input.replaceId&&(!original||original.date!==date||!attended(original)))throw Error('Select an active attended entry on this date.');
 const cutoff=source?.asOf||'';
 if((!source&&!original&&!checkedIn)||!s.campusId||!records.some(r=>r.kind==='campuses'&&r.id===s.campusId)||
 !historicalCategories.includes(skill)||!attendanceWeek(date||'').length||(!original&&(!s.startDate||date<s.startDate||!checkedIn&&date>cutoff))||ref.length<20)throw Error('Confirm the original date, category and source including the attendance reference (20 characters minimum).');
 const faculty=records.find(r=>r.id===input.employeeId&&r.kind==='staff'&&r.campusIds?.includes(s.campusId)&&['Instructor','Campus manager'].includes(r.accessRole));
 if(!faculty)throw Error('Match the instructor to an existing campus instructor.');
 const drive=['Range driving','Public road','Night driving'].includes(skill);
 const phase=['Classroom','Other approved activity'].includes(skill)?'Classroom':['Public road','Night driving','Road observation'].includes(skill)?'Road':'Yard';
 const timed=!!(input.start||input.end),hours=timed?duration(input.start||'',input.end||'',Number(input.breakMinutes||0)):Number(input.hours);
 if(timed&&(![input.start,input.end].every(value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))||input.hours&&Number(input.hours)!==hours))throw Error('Use valid clock times and remove any conflicting duration.');
 if(!Number.isFinite(hours)||hours<=0||hours>12||(!timed&&(drive||phase==='Road'))||timed&&(!input.start||!input.end||input.end<=input.start||!Number.isInteger(Number(input.breakMinutes||0))||Number(input.breakMinutes||0)<0))throw Error('Use actual times for driving or road attendance. Check duration and breaks.');
 if(drive&&!records.some(r=>r.kind==='fleet'&&r.id===input.unitId&&r.campusId===s.campusId))throw Error('Match the training vehicle.');
 const available=source&&date<=cutoff?Math.max(0,source.difference)+(original?Number(original.hours):0):original?Number(original.hours):checkedIn?12:0;
 if(hours>available+0.00001&&(!original||source&&date<=cutoff))throw Error('This would exceed the original cumulative balance. Correct conflicting entries first.');
 const same=activeSessions(s).filter((x:any)=>x.date===date&&x.id!==original?.id);
 if(same.some((x:any)=>!attended(x)||!timed||!x.start||!x.end))throw Error('Review the existing attendance or absence before allocating this day.');
 const session={id:crypto.randomUUID(),date,phase,skill,instructor:faculty.name,employeeId:faculty.id,unitId:drive?input.unitId:undefined,
  mode:drive?'Student driving':skill.endsWith('observation')?'Observation':'Instruction',attendance:'Present',studentOperatedVehicle:drive,
  ...(timed?{start:input.start,end:input.end,breakMinutes:Number(input.breakMinutes||0)}:{}),hours,reconciliationSource:ref,notes:String(input.notes||ref).trim().slice(0,2000),
  ...(skill==='Night driving'?{nightDrivingHours:hours,nightDrivingEvidence:ref}:{}),historicalAllocation:true};
 const conflict=intervalIssues(s,original?{...session,correctionOf:original.id}:session,records);
 if(conflict.length)throw Error(conflict.join(', '));
 return {...session,...(original?{historicalReplacementOf:original.id,attendance:original.attendance,mood:original.mood,...(original.missedHours!=null?{missedHours:original.missedHours}:{})}: {})};
}

/** An activity reclassification keeps the original entry and records a zero-credit void plus the documented replacement. */
export function historicalCorrection(s:R,records:R[],input:any){
 const original=activeSessions(s).find((x:any)=>x.id===input.replaceId);
 if(!original||!attended(original))throw Error('Choose the original attended entry.');
 const entry=historicalEntry(s,records,{...input,date:original.date});
 const voidEntry={id:crypto.randomUUID(),date:original.date,phase:original.phase,attendance:'Voided',hours:0,instructor:original.instructor,correctionOf:original.id,correctionReason:entry.reconciliationSource,mode:original.mode};
 return [voidEntry,entry];
}

/** Replace one reviewed attendance segment with actual non-overlapping time/activity rows.
 * Original evidence and source ceilings remain intact. Lunch is omitted from credited rows. */
export function historicalSplitCorrection(s:R,records:R[],replaceId:string,inputs:any[]){
 const original=activeSessions(s).find((x:any)=>x.id===replaceId);
 if(!original||!attended(original)||!Array.isArray(inputs)||inputs.length<1||inputs.length>24)throw Error('Choose an original attended entry and 1–24 documented segments.');
 const entries=inputs.map(input=>historicalEntry(s,records,{...input,replaceId,date:original.date}));
 if(entries.length>1&&entries.some(e=>!e.start||!e.end))throw Error('Each split segment must have actual start and end times.');
 const sorted=[...entries].sort((a,b)=>String(a.start).localeCompare(String(b.start)));
 if(sorted.some((e,i)=>i>0&&sorted[i-1].end>e.start))throw Error('Training segments overlap.');
 const total=entries.reduce((n,e)=>n+Number(e.hours),0),source=sourceAttendanceSummary(s,records);
 if(total>12||source&&original.date<=source.asOf&&total>Number(original.hours)+Math.max(0,source.difference)+0.00001)throw Error('Split time exceeds the documented source balance or 12-hour daily limit.');
 const reason=entries.map(e=>e.reconciliationSource).filter((v,i,a)=>a.indexOf(v)===i).join('; ').slice(0,2000);
 const voidEntry={id:crypto.randomUUID(),date:original.date,phase:original.phase,attendance:'Voided',hours:0,instructor:original.instructor,correctionOf:original.id,correctionReason:reason,mode:original.mode};
 return [voidEntry,...sorted.map((e,i)=>{if(i===0)return e;const {missedHours,...rest}=e;return {...rest,attendance:'Present'};})];
}

/** Explicitly posted activity following a recorded presence check-in. Never fills time automatically. */
export function checkedInDailyActivities(s:R,records:R[],date:string,inputs:any[],now:string){
 const check=records.find(r=>r.kind===dutyKind&&r.campusId===s.campusId&&r.studentId===s.id&&r.date===date&&r.status==='Present');
 const clock=fieldClock(now,fieldZone(records,s.campusId));
 if(!check||date>clock.date||!inputs.length||inputs.length>24||activeSessions(s).some((x:any)=>x.date===date&&!attended(x)))throw Error('A valid presence check-in and reviewed actual activity are required.');
 if(inputs.some(x=>!x.start||!x.end||date===clock.date&&x.end>clock.time.slice(0,5)))throw Error('Enter completed actual time intervals, not future schedule hours.');
 const rows=inputs.map(x=>({...historicalEntry(s,records,{...x,date,replaceId:undefined},true),dailyActivity:true})).sort((a,b)=>a.start.localeCompare(b.start));
 if(rows.some((x,i)=>i>0&&rows[i-1].end>x.start))throw Error('Training segments overlap.');
 const total=rows.reduce((n,x)=>n+x.hours,0),existing=activeSessions(s).filter((x:any)=>x.date===date&&attended(x)).reduce((n,x)=>n+Number(x.hours),0);
 const source=sourceAttendanceSummary(s,records);if(existing+total>12||source&&date<=source.asOf&&total>Math.max(0,source.difference)+0.00001)throw Error('Daily activity exceeds the documented balance or 12-hour limit.');
 return rows;
}


/** Drafts are management work items, never attendance evidence. They can be incomplete
 * and are immutable; only the existing reviewed allocation write may create credit. */
export const historicalDraftKind='historical-training-drafts';
export function historicalDraftInput(value:any){
 const input:any={};
 for(const key of ['date','skill','employeeId','unitId','start','end','replaceId','source','notes'])if(typeof value?.[key]==='string')input[key]=value[key].slice(0,key==='source'||key==='notes'?2000:150);
 for(const key of ['breakMinutes','hours'])if(value?.[key]!==undefined&&value[key]!==''&&Number.isFinite(Number(value[key])))input[key]=Number(value[key]);
 return input;
}
export function historicalDraftProblem(record:R,old:R|undefined,records:R[],lastDay:string){
 if(record.kind!==historicalDraftKind)return null;
 if(old)return 'Saved evidence drafts are immutable. Save a new draft revision.';
 const student=records.find(r=>r.kind==='students'&&r.id===record.studentId&&r.campusId===record.campusId);
 if(!student||!student.campusId||record.status!=='Pending evidence review'||!record.input||typeof record.input!=='object'||Array.isArray(record.input))return 'Choose a student in this campus and a pending evidence draft.';
 const input=historicalDraftInput(record.input);
 if(input.date&&(!attendanceWeek(input.date).length||input.date>lastDay))return 'Draft dates must be actual historical dates.';
 if(input.skill&&!historicalCategories.includes(input.skill))return 'Choose a valid activity category.';
 if(input.replaceId&&!activeSessions(student).some(x=>x.id===input.replaceId))return 'Choose an active original entry.';
 if(input.employeeId&&!records.some(r=>r.kind==='staff'&&r.id===input.employeeId&&r.campusIds?.includes(student.campusId)&&['Instructor','Campus manager'].includes(r.accessRole)))return 'Choose a campus instructor.';
 if(input.unitId&&!records.some(r=>r.kind==='fleet'&&r.id===input.unitId&&r.campusId===student.campusId))return 'Choose a campus vehicle.';
 return null;
}
export function draftPosted(student:R,draft:R){
 return (student.sessions||[]).some((x:any)=>x.id==='draft-entry:'+draft.id&&x.historicalAllocation===true);
}
