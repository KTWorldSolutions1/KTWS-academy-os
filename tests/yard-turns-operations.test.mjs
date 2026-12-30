import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {returningStudent,regularFieldStudent} from '../lib/returning-training.ts';
import {yardChange} from '../lib/yard-rotation.ts';
import {today} from '../lib/training.ts';
const date=today(),campus={id:'gso',kind:'campuses',name:'Greensboro',state:'NC',status:'Active'};
const staff={id:'i1',kind:'staff',name:'Instructor One',status:'Active',accessRole:'Instructor',email:'i1@example.test',campusIds:['gso']};
const manager={...staff,id:'m1',name:'Manager',accessRole:'Campus manager',email:'m@example.test'};
const truck={id:'purple',kind:'fleet',campusId:'gso',status:'Ready',name:'Purple'};
const regular={id:'s1',kind:'students',campusId:'gso',status:'Yard',name:'Regular'};
const grad={id:'s2',kind:'students',campusId:'gso',status:'Graduated',name:'Graduate'};
const other={id:'s3',kind:'students',campusId:'dal',status:'Yard',name:'Other campus'};
const block={id:'block1',kind:'training-assignments',campusId:'gso',studentId:'s2',employeeId:'i1',unitId:'purple',phase:'Yard',status:'Confirmed',supplemental:true,date,start:'09:00',end:'11:00'};
const base=[campus,staff,manager,truck,regular,grad,other,block];
assert.equal(regularFieldStudent(regular,base,date),true);
assert.equal(returningStudent(grad,base,date),true);
const turn={id:'turn1',kind:'yard-turns',campusId:'gso',date,studentId:'s2',employeeId:'i1',unitId:'purple',activity:'Straight-line backing',mode:'Driving',status:'Queued'};
assert.equal(yardChange({...turn},undefined,base,'Instructor',staff.email,new Date(date+'T14:00:00Z').toISOString()),null);
assert.equal(yardChange({...turn,id:'turn2'},undefined,[...base,turn],'Instructor',staff.email,new Date(date+'T14:00:00Z').toISOString()).status,409);
assert.equal(yardChange({...turn,id:'turn3',studentId:'s3'},undefined,base,'Campus manager',manager.email,new Date(date+'T14:00:00Z').toISOString()).status,400);
assert.equal(yardChange({...turn,id:'turn4'},undefined,base,'Instructor','someone-else@example.test',new Date(date+'T14:00:00Z').toISOString()).status,403);
const ui=readFileSync(new URL('../app/yard-rotation.tsx',import.meta.url),'utf8');
for(const text of ['Add Student','Import Today’s Training Blocks','Sync Rotation','Upcoming arrivals','trainingAssignmentId','Search eligible students'])assert.ok(ui.includes(text),text);
console.log('PASS Yard Turns manual/import controls, Greensboro campus scope, regular and supplemental eligibility, instructor authorization and duplicate blocking.');

// Completed turns can be corrected, but only by management with immutable original evidence.
const {fieldInterval}=await import('../lib/field-time.ts');
const {roadGroupSession,roadGroupIssue,roadGroupWatchIssue}=await import('../lib/road-group.ts');
const {activeSessions,validateRecord}=await import('../lib/training.ts');
const {attendanceChangeProblem}=await import('../lib/attendance.ts');
const fixedDate='2026-12-29',fixedNow='2026-12-29T19:00:00Z';
const ed={...staff,id:'ed',name:'Ed',email:'ed@example.test'},green={...truck,id:'green',name:'Green'};
const completed={...turn,id:'done',name:'Completed yard turn',studentId:regular.id,date:fixedDate,revision:4,status:'Completed',startedAt:'2026-12-29T14:00:00Z',endedAt:'2026-12-29T14:20:00Z',minutes:20,notes:'Original instruction'};
const correct={...completed,timeCorrection:{start:'09:00',end:'09:30',reason:'Compared with actual paper log'}};
const correctionBase=[...base,ed,green,completed];
assert.equal(yardChange({...correct},completed,correctionBase,'Instructor',staff.email,fixedNow).status,403);
assert.equal(yardChange({...correct,timeCorrection:{...correct.timeCorrection,reason:''}},completed,correctionBase,'Campus manager',manager.email,fixedNow).status,400);
assert.equal(yardChange({...correct,timeCorrection:{...correct.timeCorrection,end:'16:00'}},completed,correctionBase,'Campus manager',manager.email,fixedNow).status,400);
assert.equal(yardChange({...correct},completed,[...correctionBase,{...completed,id:'overlap',studentId:'different',startedAt:'2026-12-29T14:25:00Z',endedAt:'2026-12-29T14:40:00Z'}],'Campus manager',manager.email,fixedNow).status,409);
assert.equal(yardChange(correct,completed,correctionBase,'Campus manager',manager.email,fixedNow),null);
assert.equal(correct.minutes,30);assert.equal(correct.timeCorrections[0].before.minutes,20);assert.equal(correct.notes,completed.notes);assert.equal(correct.timeCorrection,undefined);assert.equal(correct.timeCorrections[0].by,manager.email);
assert.equal(fieldInterval(fixedDate,'09:00','09:30','America/Chicago',fixedNow).startedAt,'2026-12-29T15:00:00.000Z');
assert.equal(fieldInterval('2026-11-01','01:15','01:45','America/New_York',fixedNow),null);

// 4 students in Ed's road truck while the manager has a separate yard student in Purple.
const passengers=Array.from({length:4},(_,i)=>({...regular,id:'road-'+i,name:'Road student '+i,revision:1,status:'Road',sessions:[]}));
const activeYard={...completed,id:'yard-live',employeeId:manager.id,studentId:regular.id,unitId:truck.id,status:'In progress',date:fixedDate,startedAt:'2026-12-29T17:00:00Z',endedAt:undefined,minutes:undefined};
const operations=[...base,ed,green,activeYard,...passengers];
const makeRows=(groupId='group-a',start='12:05',end='12:20',driver=0,unit=green,teacher=ed)=>passengers.map((s,i)=>({...s,sessions:[roadGroupSession({id:groupId+'-'+i,groupId,date:fixedDate,start,end,driver:i===driver,instructor:teacher,truck:unit,notes:'Actual segment per instructor trip log'})]}));
const rows=makeRows();
assert.equal(roadGroupIssue(rows,operations,'Campus manager',manager.email,fixedNow),null);
assert.equal(roadGroupIssue(rows,operations,'Instructor',ed.email,fixedNow),null);
assert.match(roadGroupIssue(rows,operations,'Instructor',staff.email,fixedNow),/own training/);
assert.equal(rows.filter(s=>activeSessions(s)[0].studentOperatedVehicle).length,1);
assert.equal(rows.filter(s=>activeSessions(s)[0].mode==='Observation').length,3);
for(const s of rows){assert.equal(s.sessions[0].hours,.25);assert.equal(validateRecord(s),null);assert.equal(attendanceChangeProblem(s,passengers.find(p=>p.id===s.id),fixedDate),null);}
assert.match(roadGroupIssue(makeRows('bad','12:05','12:20',-1),operations,'Campus manager',manager.email,fixedNow),/one actual student driver/);
assert.match(roadGroupIssue(makeRows('bad2','12:05','12:20',0,truck),operations,'Campus manager',manager.email,fixedNow),/overlaps a yard turn/);
assert.match(roadGroupIssue(makeRows('bad3','12:05','12:20',0,green,manager),operations,'Campus manager',manager.email,fixedNow),/overlaps a yard turn/);
assert.match(roadGroupIssue(makeRows('future','14:30','15:00'),operations,'Campus manager',manager.email,fixedNow),/actual completed/);
assert.match(roadGroupIssue(rows,operations.map(s=>s.id===passengers[1].id?{...s,campusId:'dal'}:s),'Campus manager',manager.email,fixedNow),/not eligible/);
assert.match(roadGroupWatchIssue(rows,operations,[{state:'Running',campus:'gso',day:fixedDate,student:passengers[0].id,employee:ed.id,unit:green.id,events:[{op:'start',at:'2026-12-29T17:10:00Z'}]}],fixedNow),/Digital Log/);
const uiRoad=readFileSync(new URL('../app/road-group-log.tsx',import.meta.url),'utf8');
assert.match(uiRoad,/Save road interval/);assert.match(ui,/Edit actual time/);
console.log('PASS audited yard time corrections and independent road-group driving/observation, conflicts, role and campus scope.');


// Confirmed group windows travel with the student, not a specific truck.
const {crewStudentIssue,supplementalFieldWindows}=await import('../lib/field-crew.ts');
const returning={...grad,id:'returning',sessions:[]};
const published={id:'published',kind:'rotation-days',campusId:'gso',date:fixedDate,status:'Published',blocks:[{start:'12:00',end:'14:00',studentIds:[returning.id]}]};
const confirmed=[...operations,returning,published];
assert.equal(crewStudentIssue(returning,confirmed,'gso',fixedDate,'Yard',manager.id,truck.id),'');
assert.equal(crewStudentIssue(returning,confirmed,'gso',fixedDate,'Road',ed.id,green.id),'');
assert.deepEqual(supplementalFieldWindows(returning,confirmed,'gso',fixedDate,'Road',ed.id,green.id),[{start:'12:00',end:'14:00'}]);
const returnedRoad={...returning,sessions:[roadGroupSession({id:'return-drive',groupId:'return-road',date:fixedDate,start:'12:05',end:'12:20',driver:true,instructor:ed,truck:green,notes:'Actual synthetic interval within published group'})]};
assert.equal(roadGroupIssue([returnedRoad],confirmed,'Campus manager',manager.email,fixedNow),null);
assert.match(roadGroupIssue([returnedRoad],[...operations,returning,{...published,blocks:[{...published.blocks[0],conditional:true}]}],'Campus manager',manager.email,fixedNow),/not eligible/);
assert.match(roadGroupIssue([returnedRoad],[...operations,returning,{...published,blocks:[{...published.blocks[0],start:'13:00'}]}],'Campus manager',manager.email,fixedNow),/within the confirmed/);
console.log('PASS published confirmed group can move between yard and road, conditional/outside-window credit blocked.');
