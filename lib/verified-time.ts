import {driving} from './accountability.ts';
import {localTime} from './academy-one.ts';
import {duration,type RecordData as R} from './training.ts';

// Attendance records use minute boundaries. Keep the exact signed intervals in training_watch.
export function verifiedEntries(w:any,student:R,zone:string){
 const events=JSON.parse(w.events);
 if(w.state!=='Verified'||!events.some((e:any)=>e.op==='verify')||events.at(-1)?.op==='propose'||
 w.student!==student.id||w.campus!==student.campusId||['Withdrawn','Enrollment pending'].includes(student.status))throw Error('Verify this student and resolve any open timer corrections first.');
 if(student.sessions?.some((s:any)=>s.watchId===w.id))throw Error('This statement has already been posted. Use Attendance corrections.');
 const entries:any[]=[];
 for(const [i,e] of events.entries()){
  if(e.state!=='Running')continue;
  const drives=driving.includes(e.activity),observes=e.activity==='Observation';
  if(!drives&&!observes&&!['Pre-trip inspection','Classroom instruction','Coupling and uncoupling'].includes(e.activity))continue;
  if((e.activity==='Pre-trip inspection'||e.activity==='Coupling and uncoupling')&&e.phase!=='Yard')continue;
  const startMs=Date.parse(e.at),stopMs=Date.parse(events[i+1]?.at);
  const correction=events.filter((x:any)=>x.op==='approveCorrection'&&x.index===i).at(-1);
  const limit=correction?Math.min(stopMs,startMs+correction.duration):stopMs;
  const begin=Math.ceil(startMs/60000)*60000,endMs=Math.floor(limit/60000)*60000;
  if(endMs<=begin)continue;
  const first=localTime(new Date(begin).toISOString(),zone),last=localTime(new Date(endMs).toISOString(),zone);
  if(first.date!==w.day||last.date!==w.day||first.time<e.start||last.time>e.end||last.time<=first.time||
   drives&&!w.unit)throw Error('Check the assigned time, equipment and local campus date.');
  const hours=duration(first.time,last.time,0);
  const notes=events.find((x:any)=>x.op==='verify').note;
  if(e.activity==='Night driving'&&notes.trim().length<10)throw Error('Night driving requires documented conditions. Use Attendance review.');
  entries.push({id:'watch:'+w.id+':'+i,watchId:w.id,watchRevision:w.revision,date:w.day,start:first.time,end:last.time,breakMinutes:0,
   phase:e.phase,attendance:'Present',mode:drives?'Student driving':observes?'Observation':'Instruction',hours,instructor:e.instructor,
   employeeId:w.employee,unitId:w.unit,studentOperatedVehicle:drives,skill:e.activity,notes,
   ...(e.activity==='Night driving'?{nightDrivingHours:hours,nightDrivingEvidence:notes}:{})});
 }
 if(!entries.length)throw Error('No complete instructional minutes to post. The signed statement is preserved.');
 return entries;
}
