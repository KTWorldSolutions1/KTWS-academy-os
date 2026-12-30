import {campusTimeZone} from './communication-policy.ts';
import {campusZone} from './academy-one.ts';
import {reportFriday} from './campus-workflows.ts';
import {activeSessions,type RecordData as R} from './training.ts';

export function fieldZone(records:R[],campusId:string){
 const campus=records.find(r=>r.kind==='campuses'&&r.id===campusId);
 return campusTimeZone(campus)||campusZone(campus||({name:''} as R));
}
const clockFormatters=new Map<string,Intl.DateTimeFormat>();
export function fieldClock(iso:string,zone:string){
 const value=new Date(iso);
 if(!Number.isFinite(value.getTime()))return {date:'',time:''};
 let formatter=clockFormatters.get(zone);
 if(!formatter){formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});clockFormatters.set(zone,formatter);}
 const pieces=formatter.formatToParts(value);
 const get=(key:string)=>pieces.find(p=>p.type===key)?.value||'';
 return {date:[get('year'),get('month'),get('day')].join('-'),time:[get('hour'),get('minute'),get('second')].join(':')};
}
// Resolve a local wall clock unambiguously, including DST. Never interpret it in the device's zone.
function localInstant(date:string,time:string,zone:string){
 if(!reportFriday(date)||!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time))return null;
 const clock=time.length===5?time+':00':time;
 const utc=Date.parse(date+'T'+clock+'Z'),matches:number[]=[];
 for(let offset=0;offset<=8*60;offset+=30){
  const candidate=utc+offset*60000,local=fieldClock(new Date(candidate).toISOString(),zone);
  if(local.date===date&&local.time===clock)matches.push(candidate);
 }
 return matches.length===1?matches[0]:null;
}
export function fieldInterval(date:string,start:string,end:string,zone:string,now:string){
 const a=localInstant(date,start,zone),b=localInstant(date,end,zone);
 if(a===null||b===null||b<=a||b>Date.parse(now)||b-a>12*3600000)return null;
 const seconds=(t:string)=>{const [h,m,s=0]=t.split(':').map(Number);return h*3600+m*60+s;};
 if(b-a!==(seconds(end)-seconds(start))*1000)return null;
 return {startedAt:new Date(a).toISOString(),endedAt:new Date(b).toISOString(),minutes:Math.round((b-a)/600)/100};
}
export function intersects(a:string,b:string,c:string,d:string){return Date.parse(a)<Date.parse(d)&&Date.parse(c)<Date.parse(b);}
export function yardIntervalConflict(records:R[],turn:R,start:string,end:string,now:string){
 return records.some(x=>x.kind==='yard-turns'&&x.id!==turn.id&&x.campusId===turn.campusId&&['Completed','In progress'].includes(x.status)&&
  intersects(start,end,x.startedAt,x.status==='In progress'?now:x.endedAt)&&
  (x.studentId===turn.studentId||((turn.mode==='Driving'&&x.mode!=='Observing'||x.mode==='Driving'&&turn.mode!=='Observing')&&(x.unitId===turn.unitId||x.employeeId===turn.employeeId))));
}
export function roadEvidenceConflictsWithYard(records:R[],turn:R,start:string,end:string,now:string){
 const zone=fieldZone(records,turn.campusId),firstDay=fieldClock(start,zone).date,lastDay=fieldClock(end,zone).date;
 return records.some(s=>s.kind==='students'&&s.campusId===turn.campusId&&activeSessions(s).some((x:any)=>{
  if(x.date<firstDay||x.date>lastDay||x.phase!=='Road'||!['Present','Late','Left early'].includes(x.attendance)||!x.start||!x.end)return false;
  const interval=fieldInterval(x.date,x.start,x.end,zone,now);
  return interval&&intersects(start,end,interval.startedAt,interval.endedAt)&&
   (s.id===turn.studentId||(turn.mode!=='Observing'&&x.mode==='Student driving'&&x.studentOperatedVehicle===true&&(turn.unitId===x.unitId||turn.employeeId===x.employeeId)));
 }));
}
