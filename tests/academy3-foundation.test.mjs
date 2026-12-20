import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import {recognitionPlan,rosterFingerprint,recognitionId} from '../scripts/academy3-cohort-recognition.mjs';
import {ceremonyFor,lifecycleSummary} from '../lib/ceremony-recognition.ts';
import {attendanceRoster} from '../lib/attendance.ts';
const campus={id:'test-campus',kind:'campuses',name:'Greensboro',revision:1},cls={id:'test-class',kind:'classes',campusId:campus.id,startDate:'2026-11-02',revision:1};
const students=Array.from({length:11},(_,i)=>({id:'test-student-'+i,kind:'students',name:'Fictional student '+i,studentNumber:'TEST-'+i,campusId:campus.id,classId:cls.id,status:i?'Road':'Inactive',revision:2,sessions:[{id:'session-'+i,date:'2026-11-09',phase:'Classroom',attendance:'Present',hours:2,mode:'Instruction'}]}));
const records=[campus,cls,...students],before=JSON.stringify(records),hash=rosterFingerprint(students);
const {recognition,guards}=recognitionPlan(records,hash,'2026-12-20T12:00:00Z');
assert.equal(JSON.stringify(records),before,'Recognition must never mutate training records');
assert.equal(recognitionPlan(records,[hash,'nonmatch'],'2026-12-20T12:00:00Z').recognition.studentIds.length,11);
assert.equal(guards.length,13);assert.equal(recognition.studentIds.length,11);assert.equal(recognition.individualAttendance,'Not recorded');
assert(recognition.reviews[students[0].id].some(x=>x.includes('Enrollment')));
assert.equal(ceremonyFor(students[1],[...records,recognition]).id,recognitionId);
assert.equal(ceremonyFor({...students[1],campusId:'other-campus'},[recognition]),undefined);
assert.equal(lifecycleSummary(students[1],[...records,recognition]).course,'Completion not recorded');
assert.equal(lifecycleSummary(students[1],[...records,recognition]).cdl,'Issuance not verified');
assert.equal(attendanceRoster(students,'Road').length,10,'Ceremony does not remove active students from attendance');
assert.throws(()=>recognitionPlan(records.slice(0,-1),hash),/roster/);
assert.throws(()=>recognitionPlan(records.map(r=>r.id===students[0].id?{...r,name:'Mismatch'}:r),hash),/roster/);
assert.throws(()=>recognitionPlan([...records,{...campus,id:'duplicate'}],hash),/Campus/);
assert.throws(()=>recognitionPlan(records,hash,'2026-12-17T12:00:00Z'),/not occurred/);

const db=new DatabaseSync(':memory:');db.exec(readFileSync('cloudflare/schema.sql','utf8'));
db.prepare('INSERT INTO records VALUES(?,?,?,?,?,?)').run(recognition.id,'academy-owner',recognition.kind,JSON.stringify(recognition),1,recognition.recordedAt);
assert.equal(db.prepare("SELECT count(*) AS n FROM audit WHERE action='Ceremony recognition'").get().n,1);
assert.throws(()=>db.prepare('INSERT INTO records VALUES(?,?,?,?,?,?)').run(recognition.id,'academy-owner',recognition.kind,JSON.stringify(recognition),1,recognition.recordedAt));
assert.equal(db.prepare('SELECT count(*) AS n FROM audit').get().n,1);db.close();
// Exercise actual service-worker event handlers, including offline and caching behavior.
const listeners={},cached=[],removed=[],network=[],cache={addAll:async paths=>cached.push(...paths),match:async p=>p==='/offline.html'?new Response('offline-public'):undefined};
let activated=false;
runInNewContext(readFileSync('public/sw.js','utf8'),{URL,Response,self:{location:{origin:'https://academy.test'},addEventListener:(name,fn)=>listeners[name]=fn,skipWaiting:()=>{activated=true;}},caches:{open:async()=>cache,keys:async()=>['academy-public-old','unrelated-cache'],delete:async k=>removed.push(k),match:async p=>cache.match(p)},fetch:async r=>{network.push(r.url);throw Error('offline');}});
let pending;listeners.install({waitUntil:p=>pending=p});await pending;
assert(!cached.some(p=>p.startsWith('/api')||p==='/'||p.endsWith('.js')));
listeners.activate({waitUntil:p=>pending=p});await pending;assert.deepEqual(removed,['academy-public-old']);assert(!activated);
for(const url of ['https://academy.test/api/records','https://academy.test/api/files?key=private','https://other.test/icon.png']){let responded=false;listeners.fetch({request:{method:'GET',url,mode:'navigate'},respondWith:()=>responded=true});assert.equal(responded,false,url);}
let response;listeners.fetch({request:{method:'GET',url:'https://academy.test/student',mode:'navigate'},respondWith:p=>response=p});assert.equal(await (await response).text(),'offline-public');
listeners.message({data:{type:'ACTIVATE_UPDATE'}});assert(activated);
const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));assert.equal(manifest.display,'standalone');for(const size of [192,512]){const icon=manifest.icons.find(x=>x.sizes===size+'x'+size);assert(icon);const bytes=readFileSync('public'+icon.src);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);}
console.log('PASS: exact roster verification, immutable ceremony evidence, audit atomicity, campus/role filtering, continued attendance, private-cache exclusion, offline fallback and branded app icons.');
