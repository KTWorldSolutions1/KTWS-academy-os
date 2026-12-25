import type {RecordData as R} from './training.ts';

export function itinerary(records:R[],employeeId:string,now=new Date()){
 const zone={timeZone:'America/New_York'};
 const date=now.toLocaleDateString('en-CA',zone);
 const time=now.toLocaleTimeString('en-GB',{...zone,hour:'2-digit',minute:'2-digit'});
 const lessons=records.filter(x=>employeeId&&x.kind==='training-assignments'&&x.employeeId===employeeId&&
  !records.some(s=>s.kind==='students'&&s.id===x.studentId&&s.status==='Withdrawn')&&x.status==='Confirmed'&&x.date===date&&x.end>time).sort((a,b)=>a.start.localeCompare(b.start));
 const first=lessons[0];
 const view=first?.phase==='Yard'?'yard-rotation':first?.phase==='Road'?'dispatch':'driver-playbook';
 return {lessons,time,view};
}
