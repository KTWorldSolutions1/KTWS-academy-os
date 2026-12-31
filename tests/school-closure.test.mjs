import assert from 'node:assert/strict';
import {campusClosedFor,closureScheduleChanges,closureTrainingEntryProblem} from '../lib/school-closure.ts';
import {calendarEntries} from '../lib/school-calendar.ts';
const closure={id:'winter-closure-greensboro-2026',kind:'closures',status:'Confirmed',campusId:'greensboro',name:'Winter campus closure',startDate:'2026-12-31',endDate:'2027-01-04'};
const rows=[closure,
 {id:'class-block',kind:'training-assignments',campusId:'greensboro',studentId:'student-a',date:'2027-01-02',phase:'Classroom',status:'Confirmed'},
 {id:'yard-block',kind:'training-assignments',campusId:'greensboro',studentId:'student-b',date:'2027-01-03',phase:'Yard',status:'Planned',supplemental:true},
 {id:'road-block',kind:'schedules',campusId:'greensboro',studentId:'student-c',date:'2027-01-04',phase:'Road',status:'Scheduled'},
 {id:'completed',kind:'training-assignments',campusId:'greensboro',studentId:'student-d',date:'2026-12-31',phase:'Road',status:'Completed'},
 {id:'dmv-test',kind:'test-bookings',campusId:'greensboro',studentId:'student-e',date:'2027-01-02',name:'CDL skills test',testType:'CDL skills test',status:'Scheduled'},
 {id:'mock-test',kind:'test-bookings',campusId:'greensboro',studentId:'student-g',date:'2027-01-03',name:'Mock skills test',testType:'Mock skills test',status:'Scheduled'},
 {id:'other-campus',kind:'training-assignments',campusId:'dallas',studentId:'student-f',date:'2027-01-02',phase:'Road',status:'Confirmed'}];
assert.equal(campusClosedFor(rows,'greensboro','2026-12-31'),true);
assert.equal(campusClosedFor(rows,'greensboro','2027-01-04'),true);
assert.equal(campusClosedFor(rows,'greensboro','2027-01-05'),false);
assert.equal(campusClosedFor(rows,'dallas','2027-01-02'),false);
const learner={id:'student-a',kind:'students',campusId:'greensboro',sessions:[]};
assert.ok(closureTrainingEntryProblem({...learner,sessions:[{id:'new',date:'2027-01-02',attendance:'Present',hours:2}]},learner,rows),'ordinary attendance and training credit is blocked during closure');
assert.equal(closureTrainingEntryProblem({...learner,sessions:[{id:'voided',date:'2027-01-02',attendance:'Voided'}]},learner,rows),null,'audited void correction remains possible');
assert.equal(closureTrainingEntryProblem({...learner,sessions:[{id:'historical',date:'2027-01-02',attendance:'Present',hours:2,historicalAllocation:true}]},learner,rows),null,'authorized historical evidence reconciliation remains possible');
const changed=closureScheduleChanges(closure,rows,'manager@example.test','2026-12-31T12:00:00.000Z');
assert.deepEqual(changed.filter(x=>x.kind==='training-assignments'||x.kind==='schedules').map(x=>x.id).sort(),['class-block','road-block','yard-block']);
assert.ok(changed.filter(x=>['training-assignments','schedules'].includes(x.kind)).every(x=>x.status==='Cancelled'&&x.cancelledBy==='manager@example.test'&&x.closureId===closure.id));
assert.equal(changed.some(x=>x.id==='completed'),false,'completed training evidence remains untouched');
assert.equal(changed.some(x=>x.id==='other-campus'),false,'other campus schedule remains untouched');
const dmv=changed.find(x=>x.id==='dmv-test');
assert.equal(dmv.status,'Scheduled','DMV booking is not assumed cancelled');
assert.equal(dmv.closureReviews[0].status,'Management review required');
assert.equal(changed.some(x=>x.id==='mock-test'),false,'mock exams are not DMV appointments');
assert.ok(calendarEntries(rows,2027,1).some(x=>x.id==='dmv-test:Appointment'),'DMV appointments remain visible on the campus calendar');
const applied=[...rows.filter(r=>!changed.some(x=>x.id===r.id)),...changed];
assert.equal(closureScheduleChanges(closure,applied,'manager@example.test','2026-12-31T12:00:00.000Z').length,0,'replaying closure reconciliation creates no duplicate changes');
console.log('PASS campus closure date scope, block cancellations, preserved completed training, DMV review flags and idempotent replay.');
