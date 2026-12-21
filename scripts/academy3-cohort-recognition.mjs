import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {ceremonyReview} from '../lib/ceremony-recognition.ts';
export const recognitionId='academy3-greensboro-2026-11-02-ceremony';
export function rosterFingerprint(students){return createHash('sha256').update(students.map(s=>String(s.studentNumber).trim()+'|'+String(s.name).toLowerCase().trim().replace(/\s+/g,' ')).sort().join('\n')).digest('hex');}
export function recognitionPlan(records,expectedFingerprint,now=new Date().toISOString()){
 const campuses=records.filter(r=>r.kind==='campuses'&&/greensboro/i.test([r.name,r.city].join(' ')));
 if(campuses.length!==1)throw Error('Campus identity needs management review');
 const campus=campuses[0],classes=records.filter(r=>r.kind==='classes'&&r.campusId===campus.id&&r.startDate==='2026-11-02');
 if(classes.length!==1)throw Error('Cohort identity needs management review');
 const cls=classes[0],students=records.filter(r=>r.kind==='students'&&r.classId===cls.id);
 if(students.some(s=>s.campusId!==campus.id)||students.length!==11||!(Array.isArray(expectedFingerprint)?expectedFingerprint:[expectedFingerprint]).includes(rosterFingerprint(students)))throw Error('Expected roster differs from live records; no recognition written');
 if(new Date(now)<new Date('2026-12-18T00:00:00-05:00'))throw Error('Ceremony date has not occurred');
 const recognition={id:recognitionId,kind:'ceremony-recognition',name:'November 2 cohort — graduation ceremony recognition',status:'Recognized',campusId:campus.id,classId:cls.id,cohortStart:'2026-11-02',ceremonyDate:'2026-12-18',studentIds:students.map(s=>s.id),individualAttendance:'Not recorded',reviews:Object.fromEntries(students.map(s=>[s.id,[...ceremonyReview(s,'2026-12-18'),...(rosterFingerprint([s])===NAME_REVIEW_FINGERPRINT?['Saved name spelling differs from the owner-supplied roster; verify legal spelling. School ID and cohort matched.']:[])]])),authorizedBy:'Owner instruction dated 2026-12-20',recordedAt:now,revision:1};
 return {recognition,guards:[campus,cls,...students].map(r=>({id:r.id,revision:r.revision}))};
}
export function execute(sql){
 // --file uses D1's import API and returns only an import summary, never SELECT rows.
 // --command uses the query API. Output is captured privately, never logged.
 const out=execFileSync('node',['node_modules/wrangler/bin/wrangler.js','d1','execute','ktws-academy-school','--remote','--json','--config','cloudflare/wrangler.jsonc','--command',sql],{encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
 const result=JSON.parse(out);if(!Array.isArray(result)||result.some(x=>x.success===false||!Array.isArray(x.results)))throw Error('Unexpected query response');return result.flatMap(r=>r.results);
}

const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
export async function main(){
 try{
  const previous=execute(`SELECT payload FROM records WHERE id=${quote(recognitionId)} AND owner='academy-owner' AND kind='ceremony-recognition'`);
  if(previous.length===1){
   const stored=JSON.parse(previous[0].payload);
   const audit=execute(`SELECT COUNT(*) AS count FROM audit WHERE owner='academy-owner' AND record_id=${quote(recognitionId)} AND action='Ceremony recognition'`);
   if(stored.status!=='Recognized'||stored.studentIds?.length!==11||stored.ceremonyDate!=='2026-12-18'||audit[0]?.count!==1)throw Error('Existing recognition requires review');
   console.log('Verified: 11 previously recognized cohort entries and their audit event; no repeated write.');return;
  }
  const raw=execute("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND kind IN ('campuses','classes','students')");
  const records=raw.map(r=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));
  const {recognition,guards}=recognitionPlan(records,[EXPECTED_ROSTER,OBSERVED_ROSTER]);
  // Revision guard prevents applying a stale roster. The audit trigger executes atomically with this INSERT.
  const predicates=guards.map(g=>`EXISTS(SELECT 1 FROM records WHERE owner='academy-owner' AND id=${quote(g.id)} AND revision=${Number(g.revision)})`).join(' AND ');
  execute(`INSERT INTO records(id,owner,kind,payload,revision,updated) SELECT ${quote(recognitionId)},'academy-owner','ceremony-recognition',${quote(JSON.stringify(recognition))},1,${quote(recognition.recordedAt)} WHERE ${predicates} AND NOT EXISTS(SELECT 1 FROM records WHERE id=${quote(recognitionId)});`);
  const verified=execute(`SELECT (SELECT COUNT(*) FROM audit WHERE owner='academy-owner' AND record_id=${quote(recognitionId)} AND action='Ceremony recognition') AS audit_count, json_array_length(payload,'$.studentIds') AS recognized_count FROM records WHERE id=${quote(recognitionId)} AND kind='ceremony-recognition'`);
  if(verified.length!==1||verified[0].recognized_count!==11||verified[0].audit_count!==1)throw Error('Recognition verification failed');
  console.log('Verified: 11 cohort recognition entries with one atomic audit event. Individual ceremony attendance, instructional hours, completion, TPR and CDL records unchanged.');
  console.log('Management review flags: '+Object.values(recognition.reviews).filter(x=>x.length).length+' students. Review privately in Academy OS.');
 }catch(error){console.error('Cohort recognition blocked: '+(error?.message?.startsWith('Expected roster')||error?.message?.includes('identity needs')?error.message:'production inspection or guarded write could not be verified')+'. No certification or training updates were attempted.');process.exitCode=1;}
}
// Aggregate identity fingerprint validates the owner's roster without publishing student names or IDs.
const EXPECTED_ROSTER='f4d7a0cb04b78af7ba8ca8ef992dd2e03b654dd9b4e37f868167de90d1ff2238';
// Observed authenticated profile: matching school ID/cohort, alternate surname spelling. Never rename automatically.
const OBSERVED_ROSTER='fda7c678774961b8a01170378c3b3a5de0ff69383c79ad33f3a09e8f54f15564';
const NAME_REVIEW_FINGERPRINT='1cbdd3eae9e117b0515fa4670401acf5f162162d1f458cc68acb8802205065b2';
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
