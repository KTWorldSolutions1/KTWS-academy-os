import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {studentGroupWindows} from '../lib/group-plan.ts';
import {studentSelfView} from '../lib/student-self.ts';
import {timedLog,conflictingLog} from '../lib/academy-one.ts';
assert.equal(timedLog('2026-12-28T12:00:00Z','2026-12-28T13:00:00Z','America/New_York','Classroom').hours,1);
assert.equal(timedLog('2026-12-28T12:00:00Z','2026-12-28T13:00:00Z','America/Chicago','Lunch / break').hours,0);
assert.ok(timedLog('2026-12-28T23:00:00Z','2026-12-29T07:00:00Z','America/New_York','Road driving').error);
assert.ok(conflictingLog({sessions:[{id:'old',date:'2026-12-28',hours:8,attendance:'Present'}]},{date:'2026-12-28',start:'07:00',end:'09:00'}));
const demo={id:'student',kind:'students',name:'Fictional learner',email:'learner@test.example',program:'Class A',status:'Yard',campusId:'campus',classId:'class',licenseNumber:'LICENSE-PRIVATE',ssnLast4:'4321',phone:'5550011000',drugScreen:{resultStatus:'Reviewed'},notes:[{text:'Private instructor note'}],documents:[{key:'PII-KEY',name:'sensitive record'}],sessions:[{id:'a',phase:'Yard',attendance:'Present',date:'2026-10-10',hours:2,instructor:'School instructor',notes:'PRIVATE LESSON NOTES'}]};
const projection=studentSelfView(demo,[{id:'campus',kind:'campuses',name:'Greensboro',status:'Active'},{id:'class',kind:'classes',name:'School class',status:'Active',campusId:'campus',startDate:'2026-10-01'}]);
for(const secret of ['LICENSE-PRIVATE','4321','5550011000','Private instructor note','PRIVATE LESSON NOTES','PII-KEY','drugScreen'])assert.ok(!JSON.stringify(projection).includes(secret),'Student view must exclude '+secret);
assert.equal(projection.hours.yard,2);
assert.deepEqual(projection.targets,{classroom:50,yard:50,road:60});
assert.equal(projection.programProgress.target,160);
assert.equal(projection.programProgress.actualDrivingTarget,20);
assert.equal(projection.programProgress.observationTarget,40);
assert.equal(projection.programProgress.nightTarget,3);
const fictitiousTX={...demo,targetTheory:40,targetYard:50,targetRoad:60,sessions:[{id:'road-a',date:'2026-10-12',phase:'Road',attendance:'Present',hours:4,mode:'Student driving',studentOperatedVehicle:true},{id:'road-b',date:'2026-10-13',phase:'Road',attendance:'Present',hours:8,mode:'Observation'}]};
const txCampus={id:'campus',kind:'campuses',name:'Mansfield, TX',status:'Active'};
const contact={id:'contact',kind:'program-contact-hours',studentId:demo.id,campusId:'campus',category:'Testing / retesting',hours:2,status:'Verified',notes:'PRIVATE CONTACT NOTES'};
const tx=studentSelfView(fictitiousTX,[txCampus,contact,{...contact,id:'foreign-contact',studentId:'another-student',hours:1}]);
assert.deepEqual(tx.targets,{classroom:54,yard:61,road:58});
assert.equal(tx.hours.roadRecorded,12);
assert.equal(tx.hours.actualDriving,4);
assert.equal(tx.hours.observation,8);
assert.equal(tx.programProgress.testing,2);
assert.equal(tx.programProgress.placementTarget,4);
assert.equal(tx.programProgress.target,180);
assert.equal(tx.programProgress.credited,14);
assert.ok(!JSON.stringify(tx).includes('PRIVATE CONTACT NOTES'));
assert.match(tx.journey.stages[1].evidence,/\/54 classroom/);
assert.match(tx.journey.stages[3].evidence,/\/61 range/);
assert.match(tx.journey.stages[4].evidence,/\/58 road and track/);
const nc=studentSelfView({...fictitiousTX,targetTheory:40},[{...txCampus,name:'Greensboro NC'}]);
assert.equal(nc.targets.classroom,50);
assert.match(nc.journey.stages[4].evidence,/4\/20 actual driving · 8\/40 highway observation/);
assert.equal(nc.programProgress.credited,12);
process.env.ACADEMY_TEST='true';process.env.PUBLIC_ORIGIN='https://academy.test';process.env.RECORDS_ENCRYPTION_KEY='ab'.repeat(32);process.env.ACADEMY_DATA_DIR=mkdtempSync(join(tmpdir(),'academy-student-self-'));process.env.STUDENT_PORTAL_ENABLED='true';
const {handle}=await import('../dist-server/index.js');
const send=(path,data,cookie)=>handle(new Request('https://academy.test'+path,{method:data?'POST':'GET',headers:{Origin:'https://academy.test','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})}));
const json=async promise=>{const r=await promise;return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
try{
 const setup=spawnSync(process.execPath,['dist-server/setup-owner.js','owner@test.example'],{env:process.env,encoding:'utf8'});
 assert.equal(setup.status,0,setup.stderr);
 const owner=await json(send('/api/auth/activate',{token:setup.stdout.split('#token=')[1].trim(),password:'unique owner test secret for portal'}));
 assert.equal(owner.status,200);
 const a={id:crypto.randomUUID(),kind:'campuses',name:'Greensboro',status:'Active'};
 const b={id:crypto.randomUUID(),kind:'campuses',name:'Mansfield',status:'Active'};
 const c={id:crypto.randomUUID(),kind:'campuses',name:'Dallas',status:'Active'};
 const sa={...demo,id:crypto.randomUUID(),campusId:a.id,classId:'',sessions:[],documents:[]};
 const sb={...demo,id:crypto.randomUUID(),name:'Foreign Texas Student',email:'texas@test.example',campusId:b.id,classId:'',sessions:[],documents:[]};
 const sc={...demo,id:crypto.randomUUID(),name:'Dallas Student',email:'dallas@test.example',campusId:c.id,classId:'',sessions:[],documents:[]};
 const init=await json(send('/api/records',{records:[a,b,c,sa,sb,sc]},owner.cookie));assert.equal(init.status,200,JSON.stringify(init.body));
 const approved={id:crypto.randomUUID(),kind:'curriculum-units',name:'Home study: brake safety',status:'Approved',campusId:a.id,program:'Class A',phase:'Classroom',code:'SAFE-BRAKE-01',version:1,sequence:1,required:false,objective:'Explain brake safety principles before a supervised practical class.',notes:'SECRET STAFF NOTES - NEVER SHARE',shareWithStudent:true,studentGuide:'SUPPLEMENTAL CAMPUS READING ABOUT SAFE BRAKES',practiceQuestions:[{id:'p1',prompt:'What should you do if the brakes need repair?',options:['Tell the instructor and do not drive','Drive immediately'],correctIndex:0,explanation:'Reported safety defects must be resolved before using the truck.'}]};
 const draft={...approved,id:crypto.randomUUID(),name:'DRAFT NEVER PUBLISH',status:'Draft',code:'SAFE-DRAFT-01',studentGuide:'DRAFT PRIVATE CLASS NOTES'};
 const texas={...approved,id:crypto.randomUUID(),name:'PRIVATE MANSFIELD STUDY',campusId:b.id,code:'SAFE-TEXAS-01',studentGuide:'OTHER CAMPUS READING'};
 const wrongProgram={...approved,id:crypto.randomUUID(),name:'CLASS B PRIVATE NOTES',program:'Class B',code:'SAFE-B-01',studentGuide:'OTHER PROGRAM READING'};
 const noShare={...approved,id:crypto.randomUUID(),name:'UNPUBLISHED CAMPUS NOTES',code:'SAFE-HIDDEN-01',shareWithStudent:false,studentGuide:'NOT PUBLISHED NOTES'};
 const schoolBooks=await json(send('/api/records',{records:[approved,draft,texas,wrongProgram,noShare]},owner.cookie));
 assert.equal(schoolBooks.status,200,JSON.stringify(schoolBooks.body));

 assert.equal((await send('/api/student/portal')).status,401);
 assert.equal((await send('/api/student/admin',{action:'invite',studentId:sa.id,approvedAuthorization:true},owner.cookie)).status,403);
 assert.equal((await send('/api/student/admin',{action:'invite',studentId:sa.id,approvedAuthorization:true},undefined)).status,403);
 const file=new FormData();
 file.set('file',new File(['Fictional permission for test student access only'],'student-portal-consent.txt',{type:'text/plain'}));
 file.set('studentId',sa.id);file.set('category','Student portal authorization');
 const upload=await json(handle(new Request('https://academy.test/api/files',{method:'POST',headers:{Origin:'https://academy.test',Cookie:owner.cookie},body:file})));
 assert.equal(upload.status,200,JSON.stringify(upload.body));
 const record=(await json(send('/api/records',null,owner.cookie))).body.records.find(x=>x.id===sa.id);
 assert.equal((await send('/api/records',{records:[{...record,documents:[{...upload.body,verified:true}]}]},owner.cookie)).status,200);
 const consentKey=upload.body.key;
 assert.equal((await send('/api/student/admin',{action:'invite',studentId:sa.id,consentKey,approvedAuthorization:false},owner.cookie)).status,400);
 const invited=await json(send('/api/student/admin',{action:'invite',studentId:sa.id,consentKey,approvedAuthorization:true},owner.cookie));
 assert.equal(invited.status,200,JSON.stringify(invited.body));
 const token=invited.body.activationLink.split('#token=')[1];assert.ok(token?.length>=32);
 const active=await json(send('/api/auth/activate',{token,password:'unique fictional learner password'}));
 assert.equal(active.status,200);
 const user=await json(send('/api/student/me',null,active.cookie));
 assert.equal(user.status,200);assert.equal(user.body.role,'Student');
 assert.equal((await send('/api/auth/me',null,active.cookie)).status,401);
 assert.equal((await send('/api/records',null,active.cookie)).status,401);
 assert.equal((await send('/api/partner/portal',null,active.cookie)).status,401);
 assert.equal((await send('/api/readiness',null,active.cookie)).status,401);
 assert.equal((await send('/api/student/admin',null,active.cookie)).status,403);
 assert.equal((await send('/api/student/admin',{action:'deactivate',accountId:'whatever'},active.cookie)).status,403);
 const day={id:'rotation-test',kind:'rotation-days',status:'Published',campusId:a.id,date:'2099-01-12',
  coverage:['PRIVATE STAFF'],fullDay:[sa.id,sb.id],blocks:[
   {start:'07:00',end:'09:00',studentIds:[sb.id]},
   {start:'14:00',end:'16:00',studentIds:[sc.id],conditional:true}]};
 const db=new DatabaseSync(join(process.env.ACADEMY_DATA_DIR,'academy.sqlite'));
 db.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)")
   .run(day.id,day.kind,JSON.stringify(day),new Date().toISOString());
 db.close();
 const windows=(s,records=[day])=>studentGroupWindows(s,records,'2099-01-01');
 assert.deepEqual(windows(sb),[]);
 assert.deepEqual(windows({...sa,status:'Withdrawn'}),[]);
 assert.deepEqual(windows(sa,[{...day,status:'Draft'}]),[]);
 assert.deepEqual(windows(sa,[day,{kind:'closures',campusId:a.id,status:'Confirmed',startDate:day.date,endDate:day.date}]),[]);
 assert.match(windows({...sc,campusId:a.id})[0].label,/Conditional/);
 assert.equal(windows({...sc,campusId:a.id},[{...day,blocks:[{...day.blocks[1],conditional:false,confirmationPending:true}]}])[0].label,'Confirmation pending');
 const portal=await json(send('/api/student/portal',null,active.cookie));assert.equal(portal.status,200,JSON.stringify(portal.body));
 assert.deepEqual(portal.body.student.groupWindows.map(x=>[x.start,x.end]),[['07:00','11:00'],['12:00','16:00']]);
 for(const value of [sb.id,sc.id,'PRIVATE STAFF'])assert.ok(!JSON.stringify(portal.body.student.groupWindows).includes(value));
 assert.equal(portal.body.student.name,'Fictional learner');
 // Academy One uses the actual student session, campus and protected approval path.
 assert.equal((await send('/api/academy-one',null,undefined)).status,403);
 const start=await json(send('/api/academy-one',{action:'start',mode:'Classroom',studentId:sb.id,campusId:b.id},active.cookie));
 assert.equal(start.status,200,JSON.stringify(start.body));
 assert.equal((await send('/api/academy-one',{action:'start',mode:'Road driving'},active.cookie)).status,409);
 const ownEvents=await json(send('/api/academy-one?campus='+b.id,null,active.cookie));
 assert.equal(ownEvents.body.events[0].student,sa.id);
 assert.equal(ownEvents.body.events[0].status,'Running');
 assert.equal((await send('/api/academy-one',{action:'approve',id:start.body.id,confirmed:true,campusId:a.id},active.cookie)).status,400);
 assert.equal((await json(send('/api/academy-one?campus='+b.id,null,owner.cookie))).body.events.length,0);
 // Simulate elapsed time only in the isolated SQLite fixture (no live records).
 const logDb=new DatabaseSync(join(process.env.ACADEMY_DATA_DIR,'academy.sqlite'));
 const fakeInstructor={id:'academy-one-test-instructor',kind:'staff',name:'Synthetic supervised instructor',status:'Active',campusIds:[a.id],accessRole:'Instructor'};
 logDb.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(fakeInstructor.id,fakeInstructor.kind,JSON.stringify(fakeInstructor),new Date().toISOString());
 const payload=JSON.stringify({mode:'Classroom',startedAt:'2026-10-20T11:00:00.000Z',endedAt:'2026-10-20T12:00:00.000Z',zone:'America/New_York',window:timedLog('2026-10-20T11:00:00Z','2026-10-20T12:00:00Z','America/New_York','Classroom')});
 logDb.prepare("UPDATE academy_one_events SET status='Pending',payload=?,revision=revision+1 WHERE id=?").run(payload,start.body.id);
 logDb.close();
 assert.equal((await json(send('/api/student/portal',null,active.cookie))).body.student.hours.classroom,0);
 const approvedLog=await json(send('/api/academy-one',{action:'approve',id:start.body.id,campusId:a.id,confirmed:true,note:'Synthetic source review confirmed actual classroom instruction.',instructorId:fakeInstructor.id},owner.cookie));
 assert.equal(approvedLog.status,200,JSON.stringify(approvedLog.body));
 assert.equal((await json(send('/api/student/portal',null,active.cookie))).body.student.hours.classroom,1);
 assert.equal((await send('/api/academy-one',{action:'approve',id:start.body.id,campusId:a.id,confirmed:true,note:'Duplicate',instructorId:fakeInstructor.id},owner.cookie)).status,403);
 const goal=await json(send('/api/academy-one',{action:'goal',goal:'Practice backing maneuvers'},active.cookie));assert.equal(goal.status,200);
 const app=await json(send('/api/academy-one',{action:'application',employer:'Private test employer',stage:'Applied',share:false},active.cookie));assert.equal(app.status,200);
 assert.ok(!JSON.stringify((await json(send('/api/academy-one?campus='+a.id,null,owner.cookie))).body).includes('Private test employer'));
 assert.equal((await send('/api/academy-one',{action:'application-update',id:app.body.id,stage:'Interview',share:true},active.cookie)).status,200);
 assert.ok(JSON.stringify((await json(send('/api/academy-one?campus='+a.id,null,owner.cookie))).body).includes('Private test employer'));
 const ack=await json(send('/api/academy-one',{action:'ack',rotationId:day.id,revision:1},active.cookie));assert.equal(ack.status,200,JSON.stringify(ack.body));
 const msg=await json(send('/api/academy-one',{action:'message',text:'Synthetic scheduling question'},active.cookie));assert.equal(msg.status,200);
 const reply=await json(send('/api/academy-one',{action:'reply',campusId:a.id,studentIds:[sa.id],text:'Synthetic campus reply'},owner.cookie));assert.equal(reply.status,200,JSON.stringify(reply.body));
 assert.ok(JSON.stringify((await json(send('/api/academy-one',null,active.cookie))).body).includes('Synthetic campus reply'));
 assert.equal((await send('/api/academy-one',{action:'reply',campusId:a.id,studentIds:[sb.id],text:'Outside campus'},owner.cookie)).status,403);
 // Employer opportunity publishing is reviewed; students cannot publish or reveal other records.
 const employerRow={id:'synthetic-employer',kind:'partners',name:'Synthetic Carrier',status:'Active',type:'Employer',campusId:a.id};
 const jobsDb=new DatabaseSync(join(process.env.ACADEMY_DATA_DIR,'academy.sqlite'));
 jobsDb.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(employerRow.id,employerRow.kind,JSON.stringify(employerRow),new Date().toISOString());
 jobsDb.close();
 const job=await json(send('/api/career-one',{action:'draft',campusId:a.id,partnerId:employerRow.id,title:'Synthetic local CDL position',description:'Example only',jobType:'Local',expires:'2099-12-31',applyUrl:'https://example.com/apply'},owner.cookie));assert.equal(job.status,200,JSON.stringify(job.body));
 assert.equal((await json(send('/api/career-one',null,active.cookie))).body.jobs.length,0);
 assert.equal((await send('/api/career-one',{action:'publish',jobId:job.body.id,confirmed:true},active.cookie)).status,403);
 assert.equal((await send('/api/career-one',{action:'publish',jobId:job.body.id,campusId:a.id,confirmed:true},owner.cookie)).status,200);
 assert.equal((await json(send('/api/career-one',null,active.cookie))).body.jobs[0].title,'Synthetic local CDL position');
 assert.equal((await send('/api/career-one',{action:'interest',jobId:job.body.id,confirmed:true},active.cookie)).status,409,'Only recorded graduates may request the approved employer contact release');

 assert.equal(portal.body.student.studyLibrary?.length,1,'Only authorized campus and program approved reading is visible');
 assert.equal(portal.body.student.studyLibrary[0].name,'Home study: brake safety');
 assert.equal(portal.body.student.studyLibrary[0].practiceQuestions[0].correctIndex,0,'Practice choices are ungraded by design');

 const serialized=JSON.stringify(portal.body);
 assert.ok(!serialized.includes('Foreign Texas Student'));
 assert.ok(!serialized.includes('Dallas Student'));
 for(const phrase of ['SECRET STAFF NOTES','DRAFT PRIVATE CLASS NOTES','OTHER CAMPUS READING','OTHER PROGRAM READING','NOT PUBLISHED NOTES'])assert.ok(!serialized.includes(phrase),'No unauthorized curriculum materials: '+phrase);
  for(const term of ['LICENSE-PRIVATE','5550011000','drugScreen','private instructor','PII-KEY'])assert.ok(!serialized.includes(term),'No private field '+term);
 // Random UUIDs may contain the digits 4321. Check forbidden field names
 // recursively and the exact scalar, rather than matching an unrelated ID.
 function assertNoPrivateIdentity(value){
  if(value&&typeof value==='object'){
   for(const [key,item] of Object.entries(value)){
    assert.ok(!['ssnLast4','licenseNumber','drugScreen','phone'].includes(key),'Forbidden private field: '+key);
    assertNoPrivateIdentity(item);
   }
  }else assert.notEqual(value,'4321','Private SSN value must not be disclosed');
 }
 assertNoPrivateIdentity(portal.body);
 assertNoPrivateIdentity({id:'00004321-0000-4000-8000-000000000000'});
 assert.throws(()=>assertNoPrivateIdentity({nested:{ssnLast4:'4321'}}));
 assert.throws(()=>assertNoPrivateIdentity({nested:{unexpected:'4321'}}));
 const requested=await json(send('/api/student/requests',{action:'request',studentId:sa.id,categories:['Enrollment agreement','Driver license']},owner.cookie));
 assert.equal(requested.status,200,JSON.stringify(requested.body));
 assert.equal((await json(send('/api/student/portal',null,active.cookie))).body.student.documentNotices.length,2);
 assert.equal((await send('/api/student/requests',{action:'request',studentId:sb.id,categories:['Driver license']},active.cookie)).status,403);
 const studentUpload=new FormData();studentUpload.set('category','Enrollment agreement');
 studentUpload.set('file',new File(['Fictional signed enrollment contract for integration test'],'agreement.txt',{type:'text/plain'}));
 const submitted=await json(handle(new Request('https://academy.test/api/files',{method:'POST',headers:{Origin:'https://academy.test',Cookie:active.cookie},body:studentUpload})));
 assert.equal(submitted.status,200,JSON.stringify(submitted.body));
 assert.equal((await json(send('/api/student/portal',null,active.cookie))).body.student.enrollmentDocuments.find(d=>d.category==='Enrollment agreement').status,'Submitted — review pending');
 assert.equal((await send('/api/files?key='+submitted.body.key,null,active.cookie)).status,200,'Student may retrieve own submitted file');
 const verify=await json(send('/api/student/requests',{action:'verify',studentId:sa.id,key:submitted.body.key},owner.cookie));
 assert.equal(verify.status,200,JSON.stringify(verify.body));
 assert.equal((await json(send('/api/student/portal',null,active.cookie))).body.student.enrollmentDocuments.find(d=>d.category==='Enrollment agreement').status,'Verified');
 const outOfScope=new FormData();outOfScope.set('category','Enrollment agreement');outOfScope.set('studentId',sb.id);
 outOfScope.set('file',new File(['Unrelated fictional Texas agreement'],'tx-agreement.txt',{type:'text/plain'}));
 const texasUpload=await json(handle(new Request('https://academy.test/api/files',{method:'POST',headers:{Origin:'https://academy.test',Cookie:owner.cookie},body:outOfScope})));
 assert.equal(texasUpload.status,200);
 assert.equal((await send('/api/files?key='+texasUpload.body.key,null,active.cookie)).status,403);
 const quiz={id:crypto.randomUUID(),kind:'quizzes',name:'Friday general knowledge early check',status:'Active',campusId:a.id,program:'Class A',type:'Quiz',week:1,studentPractice:true,questions:[
  {id:'testq1',prompt:'What should a driver do before driving?',options:['Inspect the vehicle','Skip checks'],correct:'0',subject:'General Knowledge',objective:'Vehicle inspection safety'},
  {id:'testq2',prompt:'What does a driver need to monitor before dispatch?',options:['Hours and legal limits','Only the radio'],correct:'0',subject:'General Knowledge',objective:'Legal driving limits'},
  {id:'testq3',prompt:'Why must trucks follow posted restrictions?',options:['Safety and route compliance','No reason'],correct:'0',subject:'General Knowledge',objective:'Restricted vehicle routes'}
 ]};
 assert.equal((await send('/api/records',{records:[quiz]},owner.cookie)).status,200);
 const listedQuizzes=await json(send('/api/student/exams',null,active.cookie));assert.equal(listedQuizzes.status,200);
 assert.equal(listedQuizzes.body.quizzes.length,1);
 assert.equal(JSON.stringify(listedQuizzes.body.quizzes).includes('correct'),false,'Do not expose answer keys before grading');
 const scored=await json(send('/api/student/exams',{quizId:quiz.id,answers:{testq1:0,testq2:1,testq3:0}},active.cookie));
 assert.equal(scored.status,200,JSON.stringify(scored.body));assert.equal(scored.body.score,66.67);
 const stats=await json(send('/api/student/exams',null,active.cookie));
 assert.equal(stats.body.progress.find(s=>s.subject==='General Knowledge').percent,67);
 assert.equal((await send('/api/student/exams',{quizId:quiz.id,answers:{testq1:0,testq2:0,testq3:0}},active.cookie)).status,409,'One diagnostic attempt per day');
 const list=await json(send('/api/student/admin',null,owner.cookie));assert.equal(list.status,200);
 assert.equal(list.body.accounts.length,1);
 const staff={id:crypto.randomUUID(),kind:'staff',name:'Forged staff role',email:sa.email,status:'Active',accessRole:'Campus manager',campusIds:[a.id]};
 assert.equal((await send('/api/records',{records:[staff]},owner.cookie)).status,200);
 assert.equal((await send('/api/records',null,active.cookie)).status,401,'Student account must never become an employee even if same-email staff row is forged');
 const current=(await json(send('/api/records',null,owner.cookie))).body.records.find(x=>x.id===sa.id);
 assert.equal((await send('/api/records',{records:[{...current,documents:current.documents.map(d=>({...d,verified:false}))}]},owner.cookie)).status,200);
 assert.equal((await send('/api/student/portal',null,active.cookie)).status,401,'Removing verified authorization immediately revokes student access');
 const newStudent=(await json(send('/api/records',null,owner.cookie))).body.records.find(x=>x.id===sa.id);
 assert.equal((await send('/api/records',{records:[{...newStudent,documents:newStudent.documents.map(d=>({...d,verified:true}))}]},owner.cookie)).status,200);
 assert.equal((await send('/api/student/portal',null,active.cookie)).status,200);
 const studentAccount=list.body.accounts[0].account;
 const rev=await json(send('/api/student/admin',{action:'deactivate',accountId:studentAccount},owner.cookie));
 assert.equal(rev.status,200);
 assert.equal((await send('/api/student/portal',null,active.cookie)).status,401);
 assert.equal((await send('/api/auth/login',{email:sa.email,password:'unique fictional learner password'})).status,401);
 // Exercise the real API projection for a separately consented Texas account.
 const txConsent=new FormData();txConsent.set('category','Student portal authorization');txConsent.set('studentId',sb.id);
 txConsent.set('file',new File(['Fictional Texas portal permission'],'tx-consent.txt',{type:'text/plain'}));
 const txProof=await json(handle(new Request('https://academy.test/api/files',{method:'POST',headers:{Origin:'https://academy.test',Cookie:owner.cookie},body:txConsent})));
 assert.equal(txProof.status,200,JSON.stringify(txProof.body));
 const txRecord=(await json(send('/api/records',null,owner.cookie))).body.records.find(x=>x.id===sb.id);
 assert.equal((await send('/api/records',{records:[{...txRecord,documents:[...txRecord.documents.filter(d=>d.key!==txProof.body.key),{...txProof.body,verified:true}]}]},owner.cookie)).status,200);
 const txContact={id:crypto.randomUUID(),kind:'program-contact-hours',name:'Fictional testing hours',studentId:sb.id,campusId:b.id,date:'2026-10-13',start:'07:00',end:'09:00',breakMinutes:0,category:'Testing / retesting',status:'Verified',hours:2,notes:'PRIVATE CONTACT EVIDENCE FOR TEST ONLY'};
 const foreignContact={...txContact,id:crypto.randomUUID(),studentId:sc.id,campusId:c.id,hours:1,end:'08:00'};
 const contactSave=await json(send('/api/records',{records:[txContact,foreignContact]},owner.cookie));assert.equal(contactSave.status,200,JSON.stringify(contactSave.body));
 const txInvite=await json(send('/api/student/admin',{action:'invite',studentId:sb.id,consentKey:txProof.body.key,approvedAuthorization:true},owner.cookie));assert.equal(txInvite.status,200,JSON.stringify(txInvite.body));
 const txActive=await json(send('/api/auth/activate',{token:txInvite.body.activationLink.split('#token=')[1],password:'unique fictional Texas password'}));assert.equal(txActive.status,200);
 const txPortal=await json(send('/api/student/portal',null,txActive.cookie));assert.equal(txPortal.status,200,JSON.stringify(txPortal.body));
 assert.deepEqual(txPortal.body.student.targets,{classroom:54,yard:61,road:58});
 assert.equal(txPortal.body.student.programProgress.testing,2);
 assert.equal(txPortal.body.student.programProgress.credited,2);
 assert.ok(!JSON.stringify(txPortal.body).includes('PRIVATE CONTACT EVIDENCE'));
 assert.ok(!JSON.stringify(txPortal.body).includes(sc.id));
 process.env.STUDENT_PORTAL_ENABLED='false';
 assert.equal((await send('/api/student/admin',{action:'invite',studentId:sb.id,approvedAuthorization:true},owner.cookie)).status,503);
 console.log('PASS: opt-in student-only role, three-campus isolation, no PII in progress view, verified consent revocation, owner-only invitations and session shutdown.');
}finally{rmSync(process.env.ACADEMY_DATA_DIR,{recursive:true,force:true});}
