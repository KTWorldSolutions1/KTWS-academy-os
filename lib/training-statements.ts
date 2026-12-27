import {activeSessions,type RecordData as R} from './training.ts';
import {attendanceTotals} from './attendance.ts';
import {historicalLedger} from './polischool-audit.ts';
import {timeMinutes} from './staff-scheduling.ts';

export type Sheet={title:string;lines:string[];bars?:{start:number;end:number;lane:number}[]};
const hours=(n:number)=>Number(n.toFixed(2))+' h';
export function dailyStatement(s:R,records:R[],date:string):Sheet{
 const campus=records.find(r=>r.kind==='campuses'&&r.id===s.campusId);
 const t=attendanceTotals(s,[date]);
 const ledger=historicalLedger(s,records);
 const through=activeSessions(s).filter((x:any)=>x.date<=date);
 const cumulative=attendanceTotals({...s,sessions:through}).attendance;
 const lines=[s.name+' | ID '+(s.studentNumber||'Not recorded')+' | '+(campus?.name||'Campus unconfirmed')+' | '+(s.cohort||'Cohort unconfirmed'),
 'Attendance '+hours(t.attendance)+' | Classroom '+hours(t.classroom)+' | Pre-trip '+hours(t.preTrip)+' | Range '+hours(t.range),
 'Range driving '+hours(t.driving-t.road)+' | Road driving '+hours(t.road)+' | Night subset '+hours(t.night)+' | Observation '+hours(t.observation),
 'Unclassified road '+hours(t.roadUnclassified)+' | Other approved (included) '+hours(t.other),
 'Dated attendance through this day '+hours(cumulative)+' | Driving is included, not additional.',
 ...(ledger&&ledger.asOf<=date?['Source attendance '+hours(ledger.credited)+' through '+ledger.asOf+' (overlaps dated records)']:[]),
 'Instructor records and equipment'];
 const bars:NonNullable<Sheet['bars']>=[];
 if(!t.rows.length)lines.push('No entry recorded. No absence or credit inferred.');
 for(const r of t.rows){
  const unit=records.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===s.campusId);
  const drive=r.mode==='Student driving'&&r.studentOperatedVehicle===true;
  lines.push([r.start&&r.end?r.start+'-'+r.end:'Time unavailable',r.phase,r.skill,r.mode,r.attendance,hours(Number(r.hours||0)),r.breakMinutes!=null?r.breakMinutes+' min break':'Break not recorded'].filter(Boolean).join(' | '),
    [r.instructor||'Instructor unrecorded',unit?.name||r.unitId||'No unit recorded',r.watchId?'Verified timer source':'Review signature',r.notes].filter(Boolean).join(' | '));
  const start=timeMinutes(r.start||''),end=timeMinutes(r.end||'');
  if(start>=0&&end>start&&end<=1440&&['Present','Late','Left early'].includes(r.attendance))bars.push({start,end,lane:r.mode==='Observation'?3:drive?2:r.phase==='Classroom'?0:1});
 }
 for(const x of (s.sessions||[]).filter((r:any)=>r.date===date&&r.correctionOf))lines.push('Correction '+x.correctionOf+' - '+x.attendance+' '+hours(Number(x.hours||0))+' | '+(x.correctionReason||'Reference pending'));
 lines.push('Review draft. Student acknowledgment is not assumed. See Digital Log for electronic responses.');
 return {title:'Daily training log | '+date,lines,bars};
}
export function statements(students:R[],records:R[],from:string,to:string){
 const sheets:Sheet[]=[];
 for(const s of new Map(students.map(s=>[s.id,s])).values()){
  const dates=new Set<string>((s.sessions||[]).filter((x:any)=>x.date&&(!from||x.date>=from)&&(!to||x.date<=to)).map((x:any)=>x.date));
  if(from&&from===to)dates.add(from);
  for(const d of [...dates].sort())sheets.push(dailyStatement(s,records,d));
 }
 return sheets;
}
