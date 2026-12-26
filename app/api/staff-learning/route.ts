import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {database} from '../../../lib/storage';
import {canViewSchoolKnowledge} from '../../../lib/school-knowledge';
import {campusAllowed} from '../../../lib/enterprise';

const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function handle(req:Request,write:boolean){
 const a=await getWorkspaceAccess();
 if(!a)return reply({error:'Sign in required'},401);
 if(write&&req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Invalid origin'},403);
 try{
  const db=database(),url=new URL(req.url),policy=url.searchParams.get('policy')||'';
  const row:any=await db.prepare("SELECT payload,revision FROM records WHERE owner=? AND kind='school-knowledge' AND id=?").bind(a.scope,policy).first();
  if(!row)return reply({error:'Document unavailable'},404);
  const r=JSON.parse(row.payload),school=r.campusId==='__school__';
  if(!canViewSchoolKnowledge(a.role,r)||!school&&!campusAllowed(a.role,a.campusIds,r,[r]))return reply({error:'Document unavailable'},403);
  if(r.status!=='Published'||!r.effectiveDate||r.effectiveDate>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})||row.revision!==Number(url.searchParams.get('revision')))return reply({error:'Refresh to use the current effective revision.'},409);
  const employee=a.employeeId||a.user.userId,manager=['Owner','Regional admin'].includes(a.role)||!school&&a.role==='Campus manager';
  const key=[a.scope,policy,row.revision];
  const check:any=await db.prepare('SELECT question,options,correct FROM staff_learning_checks WHERE owner=? AND policy=? AND revision=?').bind(...key).first();
  const attempts=await db.prepare('SELECT employee,actor,completed,recorded FROM staff_learning_attempts WHERE owner=? AND policy=? AND revision=? AND (employee=? OR ?=1) ORDER BY recorded DESC').bind(...key,employee,manager?1:0).all();
  const completed=attempts.results.some((x:any)=>x.employee===employee&&x.completed===1);
  if(!write)return reply({completed,manager,history:attempts.results,check:check?{question:check.question,options:JSON.parse(check.options)}:null});
  const data:any=await req.json().catch(()=>null),now=new Date().toISOString();
  const current="EXISTS(SELECT 1 FROM records WHERE owner=? AND id=? AND revision=? AND kind='school-knowledge')";
  if(data?.action==='publish'){
   if(!manager)return reply({error:'Management required'},403);
   const {question,options,correct}=data;
   if(typeof question!=='string'||!question.trim()||question.length>500||!Array.isArray(options)||options.length<2||options.length>4||options.some(x=>typeof x!=='string'||!x.trim()||x.length>200)||new Set(options.map(x=>x.trim().toLowerCase())).size!==options.length||!Number.isInteger(correct)||correct<0||correct>=options.length)return reply({error:'Provide a question, distinct choices and one correct answer.'},400);
   const result:any=await db.prepare('INSERT OR IGNORE INTO staff_learning_checks SELECT ?,?,?,?,?,?,?,? WHERE '+current+' AND NOT EXISTS(SELECT 1 FROM staff_learning_attempts WHERE owner=? AND policy=? AND revision=?)').bind(...key,question,JSON.stringify(options),correct,a.user.email,now,...key,...key).run();
   if(!(result.meta?.changes??result.changes))return reply({error:'This revision is locked. Publish a new document revision.'},409);
   return reply({published:true});
  }
  if(data?.action!=='complete'||data.acknowledged!==true||!check&&!r.ackRequired||check&&(!Number.isInteger(data.answer)||data.answer<0||data.answer>=JSON.parse(check.options).length))return reply({error:'Read the policy, acknowledge and answer the assigned check.'},400);
  if(completed)return reply({completed:true});
  const pass=!check||data.answer===check.correct;
  const result:any=await db.prepare('INSERT OR IGNORE INTO staff_learning_attempts SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE '+current+' AND (SELECT count(*) FROM staff_learning_checks WHERE owner=? AND policy=? AND revision=?)=?').bind(crypto.randomUUID(),...key,r.campusId,employee,a.user.email,pass?1:0,check?data.answer:null,1,now,...key,...key,check?1:0).run();
  if(!(result.meta?.changes??result.changes))return reply({error:'Content changed. Reload before continuing.'},409);
  return reply({completed:pass});
 }catch{return reply({error:'Training history unavailable. Retry after refreshing.'},503)}
}
export const GET=(req:Request)=>handle(req,false);
export const POST=(req:Request)=>handle(req,true);
