import assert from 'node:assert/strict';
import {classAPolicy,classPlanningDefaults,studentPlanningTargets,texasPlanComplete} from '../lib/campus-training-policy.ts';
import {categoryHourProgress} from '../lib/training.ts';
import {graduationReadiness} from '../lib/enterprise.ts';
import {attendanceAuditKind,attendanceAuditProblem,parseAttendanceAudit} from '../lib/polischool-audit.ts';
const campuses=[['north','Greensboro NC','NC'],['dallas','Dallas,TX','TX'],['mansfield','Mansfield, TX','TX']].map(([id,name,state])=>({id,kind:'campuses',name,state,status:'Active'}));
const cls=(campusId)=>({id:'class-'+campusId,kind:'classes',name:'Class A',status:'Draft',program:'Class A',campusId});
assert.equal(classAPolicy(cls('north'),campuses).total,160);
for(const id of ['dallas','mansfield']){
 const c=cls(id); assert.equal(classAPolicy(c,campuses).total,180);
 const defaults=classPlanningDefaults(c,campuses);assert.equal(defaults.theoryHours,'');assert.equal(defaults.programHours,180);
 assert.equal(studentPlanningTargets({...c,theoryHours:50,yardHours:50,roadHours:60},campuses).targetTheory,'');
 assert.equal(studentPlanningTargets(c,campuses).targetProgramHours,180);
 assert.equal(texasPlanComplete({...c,theoryHours:54,yardHours:61,roadHours:58,otherProgramHours:7}),true);
}
const nc=studentPlanningTargets(cls('north'),campuses);assert.deepEqual(nc,{targetTheory:50,targetYard:50,targetRoad:60,targetProgramHours:160,targetRoadDriving:20,targetRoadObservation:40,targetNightDriving:3});
assert.equal(classAPolicy({...cls('unknown'),state:'TX'},campuses),null);
const s={id:'student',kind:'students',name:'Sample Student',status:'Road',campusId:'dallas',program:'Class A',targetTheory:50,targetYard:50,targetRoad:60,sessions:[]};
assert.equal(categoryHourProgress(s,campuses).target,180);
assert.ok(graduationReadiness(s,campuses).gaps.some(g=>g.startsWith('Texas program:')));
const n={...s,campusId:'north'};assert.ok(graduationReadiness(n,campuses).gaps.some(g=>g.includes('20 actual highway driving')));
const parsed=parseAttendanceAudit('Sample Student | 136 | 144 | Weekly record',[s]);assert.equal(parsed.rows[0].attended,136);assert.equal(parsed.errors.length,0);
assert.ok(parseAttendanceAudit('Sample Student | 145 | 144',[s]).errors.length);
const snapshot={id:'a',kind:attendanceAuditKind,name:'PoliSchool attendance snapshot',status:'Needs category reconciliation',studentId:s.id,campusId:s.campusId,asOf:'2026-12-25',source:'PoliSchool',sourceAttended:136,sourceOffered:144,sourceNotes:'Weekly record'};
assert.equal(attendanceAuditProblem(snapshot,undefined,[s]),null);assert.ok(attendanceAuditProblem(snapshot,snapshot,[s]));assert.ok(attendanceAuditProblem({...snapshot,campusId:'north'},undefined,[s]));
console.log('PASS campus program jurisdiction and attendance audit protection');
