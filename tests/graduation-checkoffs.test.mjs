import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {skills,criteria,validateRecord} from '../lib/training.ts';
import {graduationReadiness,validateEnterprise} from '../lib/enterprise.ts';
import {schoolLessonGraduationGaps} from '../lib/lesson-checkoffs.ts';
process.env.ACADEMY_TEST='true';
process.env.PUBLIC_ORIGIN='https://academy.test';
process.env.RECORDS_ENCRYPTION_KEY='ba'.repeat(32);
process.env.ACADEMY_DATA_DIR=mkdtempSync(join(tmpdir(),'academy-grad-'));
const {handle}=await import('../dist-server/index.js');
const send=(path,data,cookie)=>handle(new Request('https://academy.test'+path,{method:data?'POST':'GET',headers:{Origin:'https://academy.test','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})}));
const read=async promise=>{const r=await promise;return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
// Historical evidence stays valid across all campus time zones.
const date=new Date(Date.now()-86400000).toISOString().slice(0,10);
try{
 const setup=spawnSync(process.execPath,['dist-server/setup-owner.js','owner@test.example'],{env:process.env,encoding:'utf8'});
 assert.equal(setup.status,0,setup.stderr);
 const owner=await read(send('/api/auth/activate',{token:setup.stdout.split('#token=')[1].trim(),password:'unique strong owner graduation password'}));
 assert.equal(owner.status,200);
 const ca={id:crypto.randomUUID(),kind:'campuses',name:'Greensboro',status:'Active'};
 const cb={id:crypto.randomUUID(),kind:'campuses',name:'Dallas',status:'Active'};
 const session={id:'training-session',date,phase:'Classroom',attendance:'Present',hours:1,start:'09:00',end:'10:00',mode:'Instruction',instructor:'School instructor'};
 // Use a complete synthetic NC hour record: the lesson gate must still block
 // graduation independently of the state minimums.
 let dayOffset=2;
 const groups=[
  ['Classroom','Instruction',[8,8,8,8,8,8,1]],
  ['Yard','Instruction',[8,8,8,8,8,8,2]],
  ['Road','Student driving',[8,8,4]],
  ['Road','Observation',[8,8,8,8,8]]
 ];
 const trainingSessions=[session,...groups.flatMap(([phase,mode,hours])=>hours.map((h,i)=>{
  const sessionDate=new Date(Date.now()-(dayOffset++)*86400000).toISOString().slice(0,10);
  return {id:phase+'-'+mode+'-'+i,date:sessionDate,phase,mode,hours:h,start:'14:00',end:(14+h)+':00',attendance:'Present',instructor:'School instructor',...(mode==='Student driving'?{studentOperatedVehicle:true,...(i===2?{nightDrivingHours:3,nightDrivingEvidence:'Synthetic test dusk-to-dawn highway conditions and route'}:{})}:{})};
 }))];
 const proficiency=['Yard','Road'].flatMap(phase=>skills[phase].map((skill,i)=>({id:phase+'-'+i,phase,skill,level:'Proficient',signed:true,criticalError:false,rubric:Object.fromEntries(criteria[phase].map(k=>[k,'Independent'])),instructor:'School instructor',date})));
 const original={id:crypto.randomUUID(),kind:'students',name:'Fictional test graduate',status:'Road',campusId:ca.id,program:'Class A',sessions:trainingSessions,evaluations:proficiency,
  targetTheory:50,targetYard:50,targetRoad:60,targetRoadDriving:20,targetRoadObservation:40,targetNightDriving:3,assessments:[{id:'final',name:'Theory final',type:'Theory final',score:90,correct:9,total:10,instructor:'School instructor'}],
  theorySignoff:{assessmentId:'final',instructor:'School instructor'},testResult:'Passed',graduationReview:{instructor:'School instructor',date}};
 assert.equal(validateRecord(original),null);
 const graduated={...original,status:'Graduated'};
 assert.equal(validateEnterprise(graduated),null,'Standard school graduation is otherwise ready');
 const mainUnit={id:crypto.randomUUID(),kind:'curriculum-units',name:'School local pretrip safety unit',status:'Approved',campusId:ca.id,program:'Class A',code:'SAFE-01',version:1,sequence:1,phase:'Classroom',required:true,objective:'Identify major vehicle safety components and risks.'};
 const optional={...mainUnit,id:crypto.randomUUID(),code:'OPT-01',name:'Optional student readiness discussion',required:false};
 const otherCampus={...mainUnit,id:crypto.randomUUID(),campusId:cb.id,code:'TX-01',name:'Dallas local yard unit',phase:'Yard'};
 const initial=await read(send('/api/records',{records:[ca,cb,original,mainUnit,optional,otherCampus]},owner.cookie));
 assert.equal(initial.status,200,JSON.stringify(initial.body));
 const current=(await read(send('/api/records',null,owner.cookie))).body.records;
 assert.equal(schoolLessonGraduationGaps(original,current).length,1);
 assert.match(graduationReadiness(original,current).gaps.join('|'),/School lesson checkoff/);
 const fromDB=current.find(x=>x.id===original.id);
 const denied=await read(send('/api/records',{records:[{...fromDB,status:'Graduated'}]},owner.cookie));
 assert.equal(denied.status,400,JSON.stringify(denied.body));
 assert.match(denied.body.error,/School lesson checkoff/);
 const entry={id:crypto.randomUUID(),kind:'unit-evidence',name:'Fictional training completion',status:'Completed',campusId:ca.id,studentId:original.id,unitId:mainUnit.id,date,sourceType:'Daily attendance',sourceId:session.id,notes:'School instructor witnessed and reviewed the student training.'};
 assert.equal((await send('/api/records',{records:[entry]},owner.cookie)).status,200);
 const saved=(await read(send('/api/records',null,owner.cookie))).body.records;
 assert.equal(schoolLessonGraduationGaps(original,saved).length,0);
 const student=saved.find(x=>x.id===original.id);
 const success=await read(send('/api/records',{records:[{...student,status:'Graduated'}]},owner.cookie));
 assert.equal(success.status,200,JSON.stringify(success.body));
 const final=(await read(send('/api/records',null,owner.cookie))).body.records.find(x=>x.id===original.id);
 assert.equal(final.status,'Graduated');
 assert.equal(final.sessions.length,trainingSessions.length,'Checkoffs never manufacture training hours.');
 assert.equal(graduationReadiness(original,[...saved.filter(x=>x.id!==entry.id)]).gaps.some(x=>x.startsWith('School lesson checkoff:')),true);
 console.log('PASS: school-selected required lessons block premature graduation, optional/other-campus units ignored, and evidence-backed completion unlocks manager graduation.');
}finally{rmSync(process.env.ACADEMY_DATA_DIR,{recursive:true,force:true});}
