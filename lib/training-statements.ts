import {activeSessions,type RecordData as R} from './training.ts';
import {attendanceTotals} from './attendance.ts';
import {historicalLedger} from './polischool-audit.ts';
import {dutyGrid,recordedRest,dutyRestRecord,yardDutySpans,dutyScheduleGuide,unrecordedSchedule,dutyDuration,type DutyGrid,type DutySpan} from './duty-grid.ts';

export type Sheet={title:string;lines:string[];bars?:{start:number;end:number;lane:number}[];duty?:DutyGrid;planned?:DutySpan[]};
const hours=(n:number)=>Number(n.toFixed(2))+' h';
export function dailyStatement(s:R,records:R[],date:string):Sheet{
 const campus=records.find(r=>r.kind==='campuses'&&r.id===s.campusId);
 const t=attendanceTotals(s,[date]);
 const ledger=historicalLedger(s,records);
 const through=activeSessions(s).filter((x:any)=>x.date<=date);
 const cumulative=attendanceTotals({...s,sessions:through}).attendance;
 const rest=dutyRestRecord(s,records,date);
 const yard=yardDutySpans(s,records,date),duty=dutyGrid(t.rows,false,recordedRest(s,records,date),yard);
 const lines=[s.name+' | ID '+(s.studentNumber||'Not recorded')+' | '+(campus?.name||'Campus unconfirmed')+' | '+(s.cohort||'Cohort unconfirmed'),
 'Vehicle numbers: '+([...new Set([...t.rows,...yard].filter((r:any)=>r.unitId).map((r:any)=>records.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===s.campusId)?.name||r.unitId))].join(', ')||'Not recorded')+' | Total miles driving: Not recorded',
 'Campus address / home terminal: '+(campus?.address||'Not recorded'),
 'Attendance '+hours(t.attendance)+' | Classroom '+hours(t.classroom)+' | Pre-trip '+hours(t.preTrip)+' | Range '+hours(t.range),
 'Range driving '+hours(t.driving-t.road)+' | Road driving '+hours(t.road)+' | Night subset '+hours(t.night)+' | Observation '+hours(t.observation),
 'Unclassified road '+hours(t.roadUnclassified)+' | Other approved (included) '+hours(t.other),
 'Dated attendance through this day '+hours(cumulative)+' | Driving is included, not additional.',
 ...(ledger&&ledger.asOf<=date?['Source attendance '+hours(ledger.credited)+' through '+ledger.asOf+' (overlaps dated records)']:[]),
 'Instructor records and equipment'];
 if(!t.rows.length)lines.push('No entry recorded. No absence or credit inferred.');
 for(const r of t.rows){
  const unit=records.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===s.campusId);
  lines.push([r.start&&r.end?r.start+'-'+r.end:'Time unavailable',r.phase,r.skill,r.mode,r.attendance,hours(Number(r.hours||0)),r.breakMinutes!=null?r.breakMinutes+' min break':'Break not recorded'].filter(Boolean).join(' | '),
    [r.instructor||'Instructor unrecorded',unit?.name||r.unitId||'No unit recorded',r.watchId?'Verified timer source':'Review signature',r.notes].filter(Boolean).join(' | '));
 }
 for(const turn of yard)lines.push('Completed yard timer: '+[dutyDuration(turn.start)+'-'+dutyDuration(turn.end),turn.activity,turn.mode,records.find(r=>r.kind==='fleet'&&r.campusId===s.campusId&&r.id===turn.unitId)?.name,records.find(r=>r.kind==='staff'&&r.campusIds?.includes(s.campusId)&&r.id===turn.employeeId)?.name,turn.notes].filter(Boolean).join(' | ')+' (not extra attendance)');
 if(rest?.intervals?.length)lines.push('Reviewed non-training duty status: '+rest.intervals.map((r:any)=>r.start+'-'+r.end+' '+r.status).join(' | '));
 if(rest?.reference)lines.push('Rest source: '+rest.reference);
 for(const x of (s.sessions||[]).filter((r:any)=>r.date===date&&r.correctionOf))lines.push('Correction '+x.correctionOf+' - '+x.attendance+' '+hours(Number(x.hours||0))+' | '+(x.correctionReason||'Reference pending'));
 lines.push('Review draft. Student acknowledgment is not assumed. See Digital Log for electronic responses.');
 return {title:'Daily training log | '+date,lines,duty,planned:unrecordedSchedule(dutyScheduleGuide(s,records,date),duty.spans)};
}
export function statements(students:R[],records:R[],from:string,to:string){
 const sheets:Sheet[]=[];
 for(const s of new Map(students.map(s=>[s.id,s])).values()){
  const dates=new Set<string>((s.sessions||[]).filter((x:any)=>x.date&&(!from||x.date>=from)&&(!to||x.date<=to)).map((x:any)=>x.date));
  for(const r of records.filter(r=>(r.kind==='student-rest-days'||r.kind==='yard-turns'&&r.status==='Completed')&&r.studentId===s.id&&r.campusId===s.campusId&&(!from||r.date>=from)&&(!to||r.date<=to)))dates.add(r.date);
  if(from&&from===to)dates.add(from);
  for(const d of [...dates].sort())sheets.push(dailyStatement(s,records,d));
 }
 return sheets;
}
