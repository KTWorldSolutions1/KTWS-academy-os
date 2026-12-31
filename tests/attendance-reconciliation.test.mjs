import assert from 'node:assert/strict';
import {reconcileAttendance} from '../lib/attendance-reconciliation.ts';
import {activeSessions,instructionHours,preserveHistory} from '../lib/training.ts';
const student={id:'s',kind:'students',name:'Fictional student',status:'Yard',sessions:[]};
const input={from:'2026-11-30',to:'2026-12-02',instructor:'Confirming instructor',source:'Instructor confirmed full days and category totals.',rangeHours:2,observationHours:6,moveToYard:true,choices:{s:{attendance:'Present',mood:'yellow',notes:'Needs coaching.'}}};
const run=(s=student,i=input)=>reconcileAttendance([s],i,'2026-12-03T02:00:00Z','2026-12-02')[0];
const first=run();assert.equal(activeSessions(first).length,6);assert.equal(instructionHours(first,'Yard'),6);assert.equal(activeSessions(first).filter(s=>s.mode==='Observation').reduce((n,s)=>n+s.hours,0),18);assert.ok(first.sessions.every(s=>!s.start&&!s.end&&!s.studentOperatedVehicle));
const second=run(first);assert.equal(activeSessions(second).length,6);assert.equal(instructionHours(second),6);assert.equal(preserveHistory(first,second),null);assert.equal(second.sessions.filter(s=>s.attendance==='Voided').length,6);
const absent=run(student,{...input,choices:{s:{attendance:'Absent',mood:'green'}}});assert.equal(instructionHours(absent),0);assert.ok(absent.sessions.every(s=>s.hours===0&&!s.mood));assert.throws(()=>run(absent),/absence/);
const unrated=run(student,{...input,choices:{s:{attendance:'Present'}}});assert.ok(unrated.sessions.every(s=>!s.mood));
assert.throws(()=>run(student,{...input,to:'2026-12-03'}),/completed dates/);
assert.throws(()=>run(student,{...input,rangeHours:-1}),/nonnegative/);
assert.throws(()=>run(student,{...input,choices:{}}),/Select/);
assert.throws(()=>run(student,{...input,from:'2026-02-30'}),/completed dates/);
const original={...student,sessions:[{id:'old',date:'2026-11-30',phase:'Yard',hours:8,attendance:'Present',mode:'Instruction',instructor:'Original instructor'}]};assert.equal(preserveHistory(original,run(original)),null);
console.log('Attendance reconciliation tests passed');

const classroom=run(student,{...input,phase:'Classroom',rangeHours:4,observationHours:0});assert.equal(instructionHours(classroom,'Classroom'),12);assert.equal(instructionHours(classroom,'Yard'),0);assert.ok(classroom.sessions.every(s=>!s.start&&!s.end));
assert.throws(()=>run(student,{...input,phase:'Classroom'}),/yard observation/);
assert.throws(()=>run({...student,sessions:[{id:'prior',date:'2026-11-20',phase:'Classroom',attendance:'Present',hours:12,instructor:'Prior'},{id:'prior2',date:'2026-11-21',phase:'Classroom',attendance:'Present',hours:12,instructor:'Prior'},{id:'prior3',date:'2026-11-22',phase:'Classroom',attendance:'Present',hours:12,instructor:'Prior'},{id:'prior4',date:'2026-11-23',phase:'Classroom',attendance:'Present',hours:12,instructor:'Prior'}]},{...input,phase:'Classroom',rangeHours:4,observationHours:0}),/cap/);

import {attendanceWeek,attendanceTotals,attendanceCSV,attendanceChangeProblem} from '../lib/attendance.ts';
import {confirmedRosterEntry} from '../lib/attendance-reconciliation.ts';
import {buildDailySession} from '../lib/daily-session.ts';
import {validateRecord} from '../lib/training.ts';
const day='2026-12-31',week=attendanceWeek(day);
assert.equal(week[0],'2026-12-28');assert.equal(week[6],'2027-01-03');
assert.deepEqual(attendanceWeek('2026-02-30'),[]);
const d={confirmedHours:'2.5',hourSource:input.source,attendance:'Present',unrated:true,skill:'Pre-trip inspection'};
const direct=confirmedRosterEntry(student,day,'Yard',d,'Instructor',day);
assert.equal(attendanceChangeProblem(direct,student,day),null);
assert.equal(direct.sessions[0].start,undefined);
assert.equal(attendanceTotals(direct).preTrip,2.5);
assert.equal(attendanceTotals(direct).driving,0);
assert.throws(()=>confirmedRosterEntry(direct,day,'Yard',d,'Instructor',day),/already/);
assert.throws(()=>confirmedRosterEntry(student,day,'Road',d,'Instructor',day),/timed/);
assert.throws(()=>confirmedRosterEntry(student,day,'Classroom',{...d,hourSource:''},'Instructor',day),/source/);
const road={attendance:'Present',start:'18:00',end:'20:00',mode:'Student driving',nightDrivingHours:1,nightDrivingEvidence:'Fictional after-dark route log',unrated:true};
const entry=buildDailySession(student,road,'Road',day,'Instructor','r',day);
const logged={...student,sessions:[entry]};
assert.throws(()=>reconcileAttendance([logged],{...input,from:day,to:day},day,day),/different phase/);
assert.match(attendanceChangeProblem({...direct,sessions:[...direct.sessions,entry]},direct,day),/untimed/);
assert.match(attendanceChangeProblem({...logged,sessions:[entry,entry]},logged,day),/unique/);
assert.match(attendanceChangeProblem(logged,student,'2026-12-30'),/actual attendance date/);
assert.match(validateRecord({...logged,sessions:[entry,{...entry,id:'overlap',phase:'Yard',nightDrivingHours:0}]}),/Overlapping/);
const correction=buildDailySession(logged,{...road,reason:'Reviewed original end time',end:'19:30',reviseId:'r'},'Road',day,'Instructor','new',day);
const observation={...entry,id:'ob',start:'20:00',end:'22:00',mode:'Observation',studentOperatedVehicle:false,nightDrivingHours:0};
const absence=buildDailySession(student,{attendance:'Absent',missedHours:'4',notes:'Verified by schedule and instructor'},'Classroom',week[0],'Instructor','out',day);
const combined={...student,name:'=Fictional',sessions:[entry,correction,observation,absence]};
assert.equal(attendanceChangeProblem(combined,logged,day),null);
assert.equal(validateRecord(combined,logged),null);
assert.equal(absence.start,undefined);
const totals=attendanceTotals(combined,week);
assert.equal(totals.attendance,3.5);assert.equal(totals.driving,1.5);assert.equal(totals.night,1);assert.equal(totals.observation,2);assert.equal(totals.absences,1);assert.equal(totals.missed,4);
assert.equal(attendanceTotals(combined,['2027-01-01']).attendance,0);
assert.equal(attendanceTotals({...student,sessions:[{...absence,missedHours:undefined}]}).missing,1);
assert.equal(attendanceChangeProblem(first,student,day),null);
const csv=attendanceCSV([combined],week);assert.ok(csv.includes("'=Fictional"));assert.equal(csv.split('\r\n').length,4);
console.log('PASS attendance week, correction history, driving subsets, missed time, duplicate guard and export');

{
 const {historicalLedger,historicalCeilingIssue}=await import('../lib/polischool-audit.ts');
 const item={id:'test',campusId:'north',sessions:[{id:'a',date:'2026-11-02',attendance:'Present',hours:6}]};
 const records=[{kind:'source-attendance-audits',studentId:'test',campusId:'north',source:'PoliSchool',sourceAttended:8,sourceOffered:8,asOf:'2026-11-02'}];
 const add=date=>({...item,sessions:[...item.sessions,{id:'b',date,hours:3,attendance:'Present'}]});
 assert.ok(historicalCeilingIssue(add('2026-11-02'),item,records));
 assert.equal(historicalLedger(add('2026-11-02'),records).comparisonTotal,null);
 assert.equal(historicalCeilingIssue(add('2026-11-03'),item,records),null);
 assert.equal(historicalLedger(add('2026-11-03'),records).comparisonTotal,11);
 assert.equal(historicalLedger({...item,campusId:'other'},records),null);
}

{
 const attendance=await import('../lib/attendance.ts');
 const pending={id:'pending',kind:'students',status:'Enrollment pending',sessions:[{id:'a',date:'2026-12-28',attendance:'Present',hours:1}]};
 assert.equal(attendance.attendanceRoster([pending],'Classroom').length,0);
 assert.match(attendance.attendanceChangeProblem(pending,undefined,'2026-12-28'),/Confirm enrollment/);
}
{
 const {historicalEntry,historicalCorrection}=await import('../lib/historical-allocation.ts');
 const student={kind:'students',id:'test',campusId:'north',startDate:'2026-11-02',sessions:[]};
 const records=[{kind:'source-attendance-audits',studentId:'test',campusId:'north',source:'PoliSchool',sourceAttended:8,sourceOffered:8,asOf:'2026-11-02'},
  {kind:'campuses',name:'Greensboro',id:'north'},{kind:'staff',accessRole:'Instructor',campusIds:['north'],name:'Teacher',id:'teacher'},{kind:'fleet',campusId:'north',id:'truck'}];
 const input={employeeId:'teacher',date:'2026-11-02',skill:'Public road',source:'Fictional source document and attendance 1',unitId:'truck',start:'08:00',end:'09:30'};
 const row=historicalEntry(student,records,input);
 assert.equal(row.hours,1.5);
 assert.equal(row.studentOperatedVehicle,true);
 assert.throws(()=>historicalEntry(student,records,{...input,end:'17:00'}),/exceed/);
 assert.throws(()=>historicalEntry(student,records,{...input,source:''}),/reference/);
 assert.throws(()=>historicalEntry(student,records,{...input,employeeId:'outside'}),/instructor/);
 const same={...student,sessions:[row]};
 assert.throws(()=>historicalEntry(same,[...records,same],input),/overlap/);
 assert.equal(historicalEntry(student,records,{...input,skill:'Road observation'}).studentOperatedVehicle,false);
 const later={...student,startDate:'2026-12-14'};
 const otherRecords=records.map(r=>r.kind==='source-attendance-audits'?{...r,asOf:'2026-12-29'}:r);
 const newer=historicalEntry(later,otherRecords,{...input,date:'2026-12-15',skill:'Classroom'});
 assert.equal(newer.hours,1.5);
 const saved={...later,sessions:[newer]};
 const [voided,replacement]=historicalCorrection(saved,otherRecords,{...input,replaceId:newer.id,skill:'Range instruction',start:'08:00',end:'09:00'});
 assert.equal(voided.correctionOf,newer.id);assert.equal(voided.hours,0);assert.equal(replacement.phase,'Yard');assert.equal(replacement.hours,1);assert.equal(replacement.historicalReplacementOf,newer.id);
 assert.throws(()=>historicalCorrection(saved,otherRecords,{...input,replaceId:'unknown'}),/original/);
 console.log('PASS historical allocation evidence, all cohorts, source ceiling, overlap and audited category correction');
}
{
 const {dutyWindows,dutyChange,dutyId}=await import('../lib/student-duty-log.ts');
 const {historicalSplitCorrection,checkedInDailyActivities}=await import('../lib/historical-allocation.ts');
 const date='2026-12-29',campus={id:'gso',kind:'campuses',name:'Greensboro',state:'NC'},s={id:'learner',kind:'students',campusId:'gso',status:'Classroom',startDate:'2026-12-28',sessions:[{id:'original',date,phase:'Classroom',attendance:'Present',hours:8,mode:'Instruction',instructor:'Teacher'}]},faculty={id:'teacher',kind:'staff',name:'Teacher',accessRole:'Instructor',campusIds:['gso']};
 const records=[campus,s,faculty];assert.deepEqual(dutyWindows(s,records,date).map(w=>[w.start,w.end]),[['07:00','12:00'],['12:00','13:00'],['13:00','16:00']]);
 const check=dutyChange({id:dutyId('gso','learner',date),studentId:'learner',campusId:'gso',date,status:'Present'},undefined,records,'Instructor','teacher@test.example',date+'T12:05:00Z');
 assert.equal(check.status,'Present');assert.equal(check.checkedAt,date+'T12:05:00Z');assert.equal(check.sessions,undefined);assert.throws(()=>dutyChange({...check,status:'Voided',reason:'Mistaken check-in'},check,records,'Instructor','x',date+'T12:10:00Z'),/management/);
 const reconciledDate='2026-12-28',reconciled=dutyChange({id:dutyId('gso','learner',reconciledDate),studentId:'learner',campusId:'gso',date:reconciledDate,status:'Present',reconciliationSource:'Management confirmed attendance for this prior school day.'},undefined,records,'Campus manager','manager@test.example',date+'T12:10:00Z');
 assert.equal(reconciled.status,'Present');assert.equal(reconciled.reconciliationSource,'Management confirmed attendance for this prior school day.');assert.equal(reconciled.recordedBy,'manager@test.example');assert.equal(reconciled.checkedAt,undefined);assert.equal(reconciled.hours,undefined);
 const graduate={...s,id:'graduate',status:'Graduated',academicStatus:'Graduated',operationalStatus:'Active',holdStatus:'Off Hold',supplementalTrainingEligible:true};
 const manualGraduate=dutyChange({id:dutyId('gso','graduate',reconciledDate),studentId:'graduate',campusId:'gso',date:reconciledDate,status:'Present',reconciliationSource:'Management confirmed supplemental student attendance.'},undefined,[campus,graduate,faculty],'Campus manager','manager@test.example',date+'T12:10:00Z');
 assert.deepEqual(manualGraduate.windows,[]);assert.equal(manualGraduate.hours,undefined);
 assert.throws(()=>dutyChange({id:dutyId('gso','graduate',reconciledDate),studentId:'graduate',campusId:'gso',date:reconciledDate,status:'Present',reconciliationSource:'Management confirmed supplemental student attendance.'},undefined,[campus,{...graduate,supplementalTrainingEligible:false},faculty],'Campus manager','manager@test.example',date+'T12:10:00Z'),/eligible student/);
 assert.throws(()=>dutyChange({id:dutyId('gso','learner',reconciledDate),studentId:'learner',campusId:'gso',date:reconciledDate,status:'Present',reconciliationSource:'Management confirmed attendance for this prior school day.'},undefined,records,'Instructor','teacher@test.example',date+'T12:10:00Z'),/Historical presence/);
 assert.throws(()=>dutyChange({id:dutyId('gso','learner','2026-02-30'),studentId:'learner',campusId:'gso',date:'2026-02-30',status:'Present',reconciliationSource:'Management confirmed attendance for this prior school day.'},undefined,records,'Campus manager','manager@test.example',date+'T12:10:00Z'),/student in your training campus/);
 const input={employeeId:'teacher',skill:'Classroom',source:'Documented fictional daily training evidence',start:'07:00',end:'12:00',breakMinutes:0};
 const split=historicalSplitCorrection(s,records,'original',[input,{...input,skill:'Pre-trip inspection',start:'13:00',end:'16:00'}]);assert.equal(split.length,3);assert.equal(split[0].hours,0);assert.equal(split[1].hours+split[2].hours,8);assert.equal(split[2].phase,'Yard');
 assert.throws(()=>historicalSplitCorrection(s,records,'original',[input,{...input,start:'10:00',end:'13:00'}]),/overlap/);
 const empty={...s,sessions:[]},checkedRecords=[campus,empty,faculty,check];const actual=checkedInDailyActivities(empty,checkedRecords,date,[{...input,end:'08:00'}],date+'T14:00:00Z');assert.equal(actual[0].hours,1);assert.throws(()=>checkedInDailyActivities(empty,checkedRecords,date,[input],date+'T14:00:00Z'),/future/);
 console.log('PASS daily check-in, lunch windows and immutable multi-activity corrections');
}

{
 const {historicalDraftKind,historicalDraftInput,historicalDraftProblem,draftPosted}=await import('../lib/historical-allocation.ts');
 const student={id:'draft-student',kind:'students',campusId:'nc',name:'Test student',status:'Road',sessions:[]};
 const records=[student,{id:'staff-nc',kind:'staff',campusIds:['nc'],accessRole:'Instructor'},{id:'unit-nc',kind:'fleet',campusId:'nc'}];
 const draft={id:'draft1',kind:historicalDraftKind,campusId:'nc',studentId:student.id,name:'Historical activity evidence draft',status:'Pending evidence review',input:{skill:'Public road',date:'2026-12-10',employeeId:'staff-nc',unitId:'unit-nc',start:'08:00',end:'09:00',confirmed:true}};
 assert.equal(historicalDraftProblem(draft,undefined,records,'2026-12-29'),null);
 assert.equal(historicalDraftInput(draft.input).confirmed,undefined);
 assert.ok(historicalDraftProblem(draft,draft,records,'2026-12-29'));
 assert.ok(historicalDraftProblem({...draft,campusId:'other'},undefined,records,'2026-12-29'));
 assert.ok(historicalDraftProblem({...draft,status:'Approved'},undefined,records,'2026-12-29'));
 assert.ok(historicalDraftProblem({...draft,input:{...draft.input,date:'2027-01-01'}},undefined,records,'2026-12-29'));
 assert.equal(draftPosted(student,draft),false);
 assert.equal(draftPosted({...student,sessions:[{id:'draft-entry:draft1',historicalAllocation:true}]},draft),true);
 console.log('PASS evidence drafts never credit hours, pending only, campus isolation, posted detection');
}
