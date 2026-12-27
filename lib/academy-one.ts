import {studentLifecycle} from './student-lifecycle.ts';
import {activeSessions,categoryHourProgress,instructionHours,recordedTrainingHours,latestFinal,duration,type RecordData as R} from './training.ts';
import {rotationCalendarEntries} from './school-calendar.ts';
import {sourceAttendanceSummary} from './polischool-audit.ts';
import {unresolvedVehicleDefects} from './training-dispatch.ts';
import {graduationReadiness} from './enterprise.ts';
export const logModes=['Classroom','Range instruction','Road driving','Road observation','Lunch / break','Off duty'] as const;
export const careerStages=['Interested','Applied','Interview','Offer received','Hired','Not proceeding'] as const;
export const goalOptions=['Complete my next scheduled training block','Review permit practice questions','Practice pre-trip inspection','Practice backing maneuvers','Prepare for road instruction','Update my career profile'] as const;
export const oneManagers=['Owner','Regional admin','Campus manager'];
export const oneReviewers=[...oneManagers,'Instructor'];
export const oneCommunicators=[...oneManagers,'Instructor','Admin assistant','Enrollment specialist','Front desk'];
export const oneCareerStaff=[...oneManagers,'Enrollment specialist','Admin assistant'];
export type OneEvent={id:string;campus:string;student:string;kind:string;status:string;created_at:string;updated_at:string;payload:any;revision:number};
export function campusZone(campus:R){return /texas|dallas|mansfield|\bTX\b/i.test([campus.name,campus.state,campus.address].join(' '))?'America/Chicago':'America/New_York';}
export function localTime(iso:string,zone:string){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso));const get=(t:string)=>parts.find(p=>p.type===t)?.value||'';return {date:get('year')+'-'+get('month')+'-'+get('day'),time:get('hour')+':'+get('minute')};}
export function timedLog(startedAt:string,endedAt:string,zone:string,mode:string){
 if(!logModes.includes(mode as any))return {error:'Unknown training activity'};
 const elapsed=Date.parse(endedAt)-Date.parse(startedAt);
 if(!Number.isFinite(elapsed)||elapsed<60000||elapsed>12*3600000)return {error:'Training window must be between one minute and 12 hours. Discuss corrections with your instructor.'};
 const a=localTime(startedAt,zone),b=localTime(endedAt,zone);
 const minute=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));
 // Preserve the original timestamps; refuse cross-midnight/DST windows rather than guess.
 if(a.date!==b.date||a.time>=b.time||Math.abs((minute(b.time)-minute(a.time))*60000-elapsed)>=60000)return {error:'This window crosses a local date or clock change. Review the original timestamps manually.'};
 // Round inward to complete minutes only, never round up reported training time.
 const from=new Date(Math.ceil(Date.parse(startedAt)/60000)*60000).toISOString(),to=new Date(Math.floor(Date.parse(endedAt)/60000)*60000).toISOString();
 const s=localTime(from,zone),e=localTime(to,zone);
 if(s.date!==e.date||s.time>=e.time)return {error:'No complete instructional minute in this interval.'};
 const off=mode==='Lunch / break'||mode==='Off duty';
 return {date:s.date,start:s.time,end:e.time,hours:off?0:duration(s.time,e.time,0),phase:mode==='Classroom'?'Classroom':mode==='Range instruction'?'Yard':'Road',mode:mode==='Road driving'?'Student driving':mode==='Road observation'?'Observation':'Instruction',off};
}
export function conflictingLog(student:R,entry:{date:string;start:string;end:string}){
 return activeSessions(student).some(s=>s.date===entry.date&&['Present','Late','Left early'].includes(s.attendance)&&Number(s.hours)>0&&(!s.start||!s.end||s.start<entry.end&&s.end>entry.start));
}
export function oneMetrics(records:R[],campusId:string,day:string,time:string){
 const rows=records.filter(r=>r.kind==='campuses'?r.id===campusId:r.kind==='staff'?r.campusIds?.includes(campusId):r.campusId===campusId);
 const students=rows.filter(r=>r.kind==='students'&&r.status!=='Withdrawn');
 const active=students.filter(s=>!studentLifecycle(s,rows).graduated&&!studentLifecycle(s,rows).paused&&!['Graduated','Enrolled','Enrollment pending'].includes(s.status));
 const scheduled=rotationCalendarEntries(rows,Number(day.slice(0,4)),Number(day.slice(5,7))).filter(e=>e.date===day&&e.campusId===campusId);
 const lessons=rows.filter(r=>r.kind==='training-assignments'&&r.date===day&&['Confirmed','Completed'].includes(r.status));
 const current=lessons.filter(r=>r.status==='Confirmed'&&r.start<=time&&time<r.end);
 const unique=(ids:(string|undefined)[])=>new Set(ids.filter(Boolean)).size;
 const trucks=rows.filter(r=>r.kind==='fleet');
 const attendance=students.flatMap(s=>activeSessions(s).filter(e=>e.date===day&&['Present','Late','Left early'].includes(e.attendance)));
 const round=(n:number)=>Math.round(n*100)/100;
 return {rows,students,active,scheduled,lessons,current,trucks,
  scheduledStudents:unique([...scheduled.flatMap(e=>e.studentIds||[]),...lessons.map(r=>r.studentId)]),
  currentStudents:unique(current.map(r=>r.studentId)),currentInstructors:unique(current.map(r=>r.employeeId)),currentTrucks:unique(current.map(r=>r.unitId)),
  readyTrucks:trucks.filter(t=>t.status==='Ready'&&!unresolvedVehicleDefects(rows,t.id).length).length,
  recordedToday:round(attendance.reduce((n,e)=>n+Number(e.hours||0),0)),actualDrivingToday:round(attendance.filter(e=>e.mode==='Student driving'&&e.studentOperatedVehicle===true).reduce((n,e)=>n+Number(e.hours||0),0)),
  missingAttendance:active.filter(s=>!activeSessions(s).some(e=>e.date===day)).length};
}
/** Evidence-only coaching cues; absence of a record is NOT an absence, and
 * training gaps cannot make an automated admission/graduation decision. */
export function coachingCues(student:R,records:R[],date:string){
 const recent=new Date(date+'T12:00:00Z');recent.setUTCDate(recent.getUTCDate()-14);
 const from=recent.toISOString().slice(0,10),sessions=activeSessions(student).filter(s=>s.date>=from&&s.date<=date);
 const absent=sessions.filter(s=>s.attendance==='Absent').length;
 const final=latestFinal(student),source=sourceAttendanceSummary(student,records),progress=categoryHourProgress(student,records);
 const cues:{title:string;detail:string;action:string}[]=[];
 if(absent)cues.push({title:'Recorded absences',detail:absent+' absence entries in the previous 14 days',action:'Review attendance and ask the student about barriers.'});
 if(sessions.some(s=>s.mood==='red'))cues.push({title:'Instructor coaching',detail:'A recent instructor entry requests intervention.',action:'Review the latest skills and agree on targeted practice.'});
 if(final&&Number(final.score)<80)cues.push({title:'Theory remediation',detail:'Latest saved theory final: '+final.score+'%',action:'Plan a documented theory retake.'});
 if(source&&Math.abs(source.difference)>.01)cues.push({title:'Attendance reconciliation',detail:'PoliSchool and dated Academy OS evidence differ by '+Math.abs(source.difference)+' hours.',action:'Compare original records; do not allocate unverified time.'});
 if(['Road','Test preparation','Graduated'].includes(student.status)&&progress.remaining>0)cues.push({title:'Category evidence pending',detail:progress.remaining+' planned credited hours remain by category.',action:'Review state-specific requirements and actual dated evidence.'});
 if(student.status==='Test preparation'){
  const gaps=graduationReadiness(student,records).gaps;
  if(gaps.length)cues.push({title:'Readiness review',detail:gaps.slice(0,3).join('; ')+(gaps.length>3?' and '+(gaps.length-3)+' more':''),action:'Instructor/manager confirms readiness in the testing scheduler.'});
 }
 return cues;
}
export const oneActivities=['log','goal','application','message','ack'];
export function oneMessageText(value:unknown,max=1000){return typeof value==='string'&&value.trim().length>0&&value.trim().length<=max?value.trim():null;}
