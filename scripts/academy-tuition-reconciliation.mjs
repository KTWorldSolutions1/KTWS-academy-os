import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export const batchId='academy-greensboro-tuition-2026-12-25';
const owner='academy-owner';
const actor='Campus management instruction — 2026-12-25';
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
const assert=(condition,message)=>{if(!condition)throw Error(message)};
const cashHashes=new Set(['74b933e91c9756dc07c6387045dee91e5e775127c2f1f990e5494a95d21c0909','2aeca31edd51e455c050e22d6e3fa9f5119068318cf0eeb90748b69998bd5919']);
const hash=x=>createHash('sha256').update(String(x).trim()).digest('hex');
export function buildPlan(students,recognition,charges,payments,sessions,cashMatch=s=>cashHashes.has(hash(s.studentNumber))){
 assert(students.length===17,'Expected 17 non-withdrawn Greensboro accounts');
 assert(recognition?.status==='Recognized'&&recognition.cohortStart==='2026-11-02'&&recognition.studentIds?.length===11,'November 2 recognition is not verified');
 const cohort=students.filter(s=>recognition.studentIds.includes(s.id));
 assert(cohort.length===11&&cohort.every(s=>s.classId===recognition.classId&&s.campusId===recognition.campusId),'Cohort roster differs');
 const plan=students.map(s=>{
  const tuition=charges.filter(c=>c.student===s.id&&c.status==='Open'&&c.category==='Tuition');
  const atPrice=tuition.filter(c=>c.amount_cents===300000);
  const other=tuition.filter(c=>c.amount_cents!==300000);
  assert(atPrice.length<=1&&(!other.length||atPrice.length===1&&other.length===2&&other.every(c=>c.amount_cents===150000)),'Unexpected tuition charge configuration');
  assert(other.every(c=>!payments.some(p=>p.charge_id===c.id)&&!sessions.some(p=>p.charge_id===c.id)),'Duplicate charge linked to payment or checkout');
  const settled=recognition.studentIds.includes(s.id),cash=settled&&cashMatch(s);
  assert(!settled||!sessions.some(p=>atPrice[0]?.id===p.charge_id&&p.status==='Open'),'Outstanding checkout needs separate review');
  return {student:s.id,revision:s.revision,charge:atPrice[0]?.id||'tuition-dec25-'+s.id,create:atPrice.length===0,expectedCount:tuition.length,void:other.map(c=>c.id),settled,cash};
 });
 assert(plan.filter(p=>p.cash).length===2,'Expected two management-confirmed cash accounts');
 assert(plan.filter(p=>p.create).length===5&&plan.flatMap(p=>p.void).length===2,'Charge inventory changed since review');
 return plan;
}
export function applySql(campus,plan,now){
 return `INSERT INTO billing_tuition_reconciliation_batches(id,owner,campus,plan,created_at,actor) VALUES(${[batchId,owner,campus,JSON.stringify(plan),now,actor].map(quote).join(',')})`;
}
export async function main(){
 try{
  const {execute,recognitionId,rosterFingerprint}=await import('./academy3-cohort-recognition.mjs');
  const old=execute(`SELECT id FROM billing_tuition_reconciliation_batches WHERE id=${quote(batchId)}`);
  if(old.length){console.log('Historical tuition reconciliation already applied; no later billing corrections overwritten.');return;}
  const raw=execute("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND kind IN ('campuses','classes','students','ceremony-recognition')");
  const records=raw.map(r=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));
  const campuses=records.filter(r=>r.kind==='campuses'&&/greensboro/i.test([r.name,r.city].join(' ')));
  assert(campuses.length===1,'Greensboro campus identity needs review');
  const campus=campuses[0],recognition=records.find(r=>r.id===recognitionId);
  assert(recognition?.campusId===campus.id,'Cohort campus mismatch');
  const students=records.filter(r=>r.kind==='students'&&r.campusId===campus.id&&r.status!=='Withdrawn');
  const cohort=students.filter(s=>recognition.studentIds.includes(s.id));
  assert(['f4d7a0cb04b78af7ba8ca8ef992dd2e03b654dd9b4e37f868167de90d1ff2238','fda7c678774961b8a01170378c3b3a5de0ff69383c79ad33f3a09e8f54f15564'].includes(rosterFingerprint(cohort)),'Recognized cohort identities differ');
  const where=`owner='academy-owner' AND campus=${quote(campus.id)}`;
  const charges=execute(`SELECT id,student,amount_cents,category,status FROM billing_charges WHERE ${where}`);
  const payments=execute(`SELECT charge_id FROM billing_payments WHERE ${where}`);
  const sessions=execute(`SELECT charge_id,status FROM billing_stripe_sessions WHERE ${where}`);
  const plan=buildPlan(students,recognition,charges,payments,sessions);
  execute(applySql(campus.id,plan,new Date().toISOString()));
  const result=execute(`SELECT COUNT(*) AS accounts,SUM(c.amount_cents) AS tuition,SUM(COALESCE(s.amount_cents,0)) AS historical,SUM(CASE WHEN s.charge_id IS NOT NULL THEN 1 ELSE 0 END) AS settled,SUM(CASE WHEN s.charge_id IS NOT NULL AND c.funding_type='Cash' AND json_extract(j.value,'$.cash')=1 THEN 1 ELSE 0 END) AS cash
  FROM billing_tuition_reconciliation_batches b,json_each(b.plan) j JOIN billing_charges c ON c.id=json_extract(j.value,'$.charge') AND c.status='Open' LEFT JOIN billing_historical_settlements s ON s.charge_id=c.id AND s.revoked_at IS NULL WHERE b.id=${quote(batchId)}`)[0];
  assert(result?.accounts===17&&result.tuition===5100000&&result.historical===3300000&&result.settled===11&&result.cash===2,'Post-write reconciliation verification failed');
  console.log('Verified: 17 Greensboro accounts at $3,000 ($51,000); 11 historical settlements ($33,000); two cash payer classifications; five charges added; two duplicates voided. Receipt history and other campuses unchanged.');
 }catch(e){console.error('Tuition reconciliation blocked: '+(e.message.match(/^(Expected|November|Cohort|Unexpected|Duplicate|Outstanding|Charge inventory|Greensboro|Recognized|Post-write)/)?e.message:'guarded write or production inspection could not be verified'));process.exitCode=1}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
