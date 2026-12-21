import {pathToFileURL} from 'node:url';
import {recognitionId,execute} from './academy3-cohort-recognition.mjs';
export const historyId='academy3-greensboro-2026-11-02-theory-history';
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
export function historyPlan(recognition,students,now=new Date().toISOString()){
 if(recognition?.status!=='Recognized'||recognition.cohortStart!=='2026-11-02'||recognition.studentIds?.length!==11||new Set(recognition.studentIds).size!==11)throw Error('Recognition roster needs review');
 const roster=recognition.studentIds.map(id=>students.find(s=>s.id===id&&s.kind==='students'&&s.campusId===recognition.campusId&&s.classId===recognition.classId));if(roster.some(s=>!s))throw Error('Student roster needs review');
 return {id:historyId,kind:'theory-history',name:'November 2 cohort — historical theory course results',status:'Manager attested',campusId:recognition.campusId,classId:recognition.classId,studentIds:recognition.studentIds,averagePercent:90,result:'Satisfactory',scoreType:'Historical course average',practiceTests:{'General Knowledge':6,'Air Brakes':6,'Combination Vehicles':6},assessmentDates:null,finalExamScore:null,source:'Campus manager confirmed each student earned a 90% average and reported six practice tests per subject in this conversation. Entered retrospectively; no individual test dates or answer sheets supplied.',recordedAt:now,revision:1};
}
export async function main(){try{
 const rows=execute("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND (kind='students' OR id IN ("+quote(recognitionId)+','+quote(historyId)+'))');const records=rows.map(r=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision})),previous=records.find(r=>r.id===historyId);
 if(!previous){const recognition=records.find(r=>r.id===recognitionId),history=historyPlan(recognition,records),guards=[recognition,...records.filter(r=>history.studentIds.includes(r.id))].map(r=>`EXISTS(SELECT 1 FROM records WHERE id=${quote(r.id)} AND owner='academy-owner' AND revision=${Number(r.revision)})`).join(' AND ');
 execute(`INSERT INTO records(id,owner,kind,payload,revision,updated) SELECT ${quote(historyId)},'academy-owner','theory-history',${quote(JSON.stringify(history))},1,${quote(history.recordedAt)} WHERE ${guards} AND NOT EXISTS(SELECT 1 FROM records WHERE id=${quote(historyId)});`);}
 const result=execute(`SELECT json_array_length(payload,'$.studentIds') AS students,json_extract(payload,'$.averagePercent') AS average,(SELECT COUNT(*) FROM audit WHERE record_id=${quote(historyId)} AND owner='academy-owner' AND action='Historical theory results') AS audited FROM records WHERE id=${quote(historyId)} AND kind='theory-history' AND owner='academy-owner'`);
 if(result.length!==1||result[0].students!==11||result[0].average!==90||result[0].audited!==1)throw Error('Verification failed');
 console.log('Verified: 11 manager-attested historical theory averages at 90% with an atomic audit event. No final-exam scores, hours, sign-offs, TPR or CDL records changed.');
 }catch{console.error('Historical theory migration blocked: live roster or audit verification requires review. No final-exam or certification changes attempted.');process.exitCode=1;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
