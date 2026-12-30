import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {availableSchoolSections} from '../lib/simple-navigation.ts';
import {campusAllowed} from '../lib/enterprise.ts';
import {attendanceRoster} from '../lib/attendance.ts';
import {activeSessions,instructionHours,theoryState} from '../lib/training.ts';

// Last production deployment before Signature, 113401a. Only expand this
// inventory after reviewing changes to permissions and operational scope.
const baseline=JSON.parse(readFileSync(new URL('./pre-signature.json',import.meta.url)));
for(const [role,pages] of Object.entries(baseline.roles)){
 const ids=availableSchoolSections(role).flatMap(s=>s.pages.map(p=>p.id));
 // Explicit management request: instructors gain the campus rotation calendar only.
 // Regional admin could previously navigate to a sponsor page whose records the server denies.
 const expected=role==='Instructor'?[...pages,'calendar']:role==='Regional admin'?pages.filter(p=>p!=='sponsorships'):pages;
 if(role==='Regional admin')assert.match(readFileSync(new URL('../lib/workspace-access.ts',import.meta.url),'utf8'),/if\(kind==='sponsorships'\)return \['Owner','Campus manager','Enrollment specialist'\]\.includes\(role\)/);
 assert.deepEqual(ids.sort(),expected.sort(),role);
}
const worker=readFileSync(new URL('../cloudflare/worker.ts',import.meta.url),'utf8');
for(const route of baseline.routes)assert.ok(worker.includes("'"+route+"'")||worker.includes('"'+route+'"'),route);
for(const status of ['Classroom','Yard','Road','Graduated','Withdrawn']){
 const entry={id:'first',date:'2026-01-01',phase:'Classroom',hours:8,attendance:'Present'};
 const student={kind:'students',id:'test',status,classId:'old',targetTheory:8,sessions:[
  entry,{...entry,id:'corrected',correctionOf:'first',hours:6},
  {...entry,id:'second',phase:'Road',mode:'Observation'}]};
 const all=[student,{kind:'classes',id:'old',campusId:'north'}];
 for(const role of ['Campus manager','Instructor']){
  assert.ok(campusAllowed(role,['north'],student,all));
  assert.ok(!campusAllowed(role,['south'],student,all));
 }
 assert.equal(attendanceRoster([student],'Classroom').length,Number(status==='Classroom'));
 assert.equal(activeSessions(student).length,2);
 assert.equal(instructionHours(student,'Classroom'),6);
 assert.equal(theoryState(student).hoursMet,false);
 assert.equal(theoryState(student).signed,false);
}
console.log('PASS baseline navigation, Worker paths and historical training by lifecycle');
