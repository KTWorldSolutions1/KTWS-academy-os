import {self} from '../student/route';
import {identity} from '../../../server/context';
import {database} from '../../../lib/storage';
import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {campusAllowed} from '../../../lib/enterprise';
import {oneManagers,oneCareerStaff,oneMessageText,campusZone} from '../../../lib/academy-one';
import {validCalendarDay} from '../../../lib/group-plan';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const response=(v:any,status=200)=>Response.json(v,{status,headers});
const error=(error:string,status=400)=>response({error},status);
const parse=(r:any)=>({...JSON.parse(r.payload),id:r.id,status:r.status,partner:r.partner,campus:r.campus});
const key=(v:any)=>typeof v==='string'&&v.length>0&&v.length<=100;
const changed=(r:any)=>Number(r.meta?.changes??r.changes??0)>0;
async function record(db:any,id:string,kind:string){if(!key(id))return null;const r:any=await db.prepare("SELECT payload FROM records WHERE owner='academy-owner' AND id=? AND kind=?").bind(id,kind).first();return r?JSON.parse(r.payload):null;}
async function employer(db:any,id:string,campus:string){const p=await record(db,id,'partners');return p?.status==='Active'&&p.type==='Employer'&&p.campusId===campus?p:null;}
async function scope(req:Request,b?:any){
 const student=await self();if(student)return {kind:'student' as const,db:student.db,campus:student.campus,student:student.student,actor:student.user.email};
 const a=await getWorkspaceAccess(),db=database();
 if(a){
  const id=b?.campusId||new URL(req.url).searchParams.get('campus'),campus=await record(db,id,'campuses');
  if(!campus||campus.status!=='Active'||!oneCareerStaff.includes(a.role)||!campusAllowed(a.role,a.campusIds,campus,[]))return null;
  return {kind:'staff' as const,db,campus,role:a.role,actor:a.user.email};
 }
 const u=identity.getStore();
 if(!u?.userId.startsWith('external-'))return null;
 const link:any=await db.prepare('SELECT partner,campus FROM partner_accounts WHERE account=? AND active=1').bind(u.userId).first();
 if(!link)return null;
 const campus=await record(db,link.campus,'campuses'),partner=await employer(db,link.partner,link.campus);
 return campus?.status==='Active'&&partner?{kind:'employer' as const,db,campus,partner,actor:u.email}:null;
}
async function audit(db:any,recordId:string,action:string,actor:string,job:string){
 await db.prepare('INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'academy-owner',recordId,action,new Date().toISOString(),JSON.stringify({jobId:job}),actor).run();
}
export async function GET(req:Request){
 try{
 const c=await scope(req);if(!c)return error('Career access unavailable.',403);
 const {db,campus}=c,date=new Date().toLocaleDateString('en-CA',{timeZone:campusZone(campus)});
 const result:any=await db.prepare('SELECT * FROM academy_one_jobs WHERE campus=?'+(c.kind==='student'?" AND status='Published'":c.kind==='employer'?' AND partner=?':'')+' ORDER BY created_at DESC LIMIT 150').bind(campus.id,...(c.kind==='employer'?[c.partner.id]:[])).all();
 const jobs:any[]=[];for(const r of result.results){const p=await employer(db,r.partner,campus.id);if(!p)continue;const job=parse(r);if(c.kind==='student'&&job.expires<date)continue;jobs.push({...job,employer:p.name});}
 const referrals:any=await db.prepare('SELECT id,job,campus,partner,student,status,consent_at,reviewed_at FROM academy_one_referrals WHERE campus=?'+(c.kind==='student'?' AND student=?':c.kind==='employer'?" AND partner=? AND status='Approved'":'')+' ORDER BY consent_at DESC LIMIT 200').bind(campus.id,...(c.kind==='student'?[c.student.id]:c.kind==='employer'?[c.partner.id]:[])).all();
 const projected:any[]=[];
 for(const r of referrals.results){
  if(c.kind==='student'){projected.push({id:r.id,job:r.job,status:r.status,consentAt:r.consent_at});continue;}
  const s=await record(db,r.student,'students');if(!s||s.campusId!==campus.id||s.status==='Withdrawn')continue;
  if(c.kind==='employer'){
   const job=jobs.find(j=>j.id===r.job&&j.partner===c.partner.id&&j.status==='Published'&&j.expires>=date);
   if(!job||s.status!=='Graduated')continue;
   projected.push({id:r.id,job:r.job,status:r.status,name:s.name,email:s.email,program:s.program});
  }else projected.push({id:r.id,job:r.job,student:r.student,name:s.name,status:r.status,consentAt:r.consent_at});
 }
 return response({mode:c.kind,jobs,referrals:projected,canPublish:c.kind==='staff'&&oneManagers.includes(c.role)});
 }catch{return error('Career workflow temporarily unavailable.',503);}
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return error('Invalid origin.',403);
 let b:any;try{const raw=await req.text();if(raw.length>7000)return error('Too much data.',413);b=JSON.parse(raw);}catch{return error('Invalid input.');}
 try{
 const c=await scope(req,b);if(!c)return error('Career access unavailable.',403);
 const {db,campus,actor}=c;const date=new Date().toLocaleDateString('en-CA',{timeZone:campusZone(campus)}),now=new Date().toISOString();
 if(b.action==='draft'){
  if(c.kind==='student')return error('Employer or career staff required.',403);
  const partner=c.kind==='employer'?c.partner:await employer(db,b.partnerId,campus.id);
  if(!partner)return error('Choose an active employer in this campus.');
  const title=oneMessageText(b.title,100),description=oneMessageText(b.description,1200);
  const types=['Local','Regional','OTR','Other'];
  let link:URL;try{link=new URL(String(b.applyUrl||''));if(link.protocol!=='https:'||link.username||link.password||link.href.length>500)throw Error();}catch{return error('Provide a secure public HTTPS application link.');}
  if(!title||!description||!types.includes(b.jobType)||!validCalendarDay(b.expires)||b.expires<date)return error('Enter a title, job type, description, valid expiration and secure application link.');
  const id=crypto.randomUUID();
  await db.prepare("INSERT INTO academy_one_jobs(id,campus,partner,status,payload,actor,created_at,updated_at) VALUES(?,?,?,'Draft',?,?,?,?)").bind(id,campus.id,partner.id,JSON.stringify({title,description,jobType:b.jobType,applyUrl:link.href,expires:b.expires}),actor,now,now).run();
  await audit(db,partner.id,'Employer opportunity draft submitted',actor,id);return response({saved:true,id});
 }
 if(!key(b.jobId))return error('Select the opportunity.');
 const raw:any=await db.prepare('SELECT * FROM academy_one_jobs WHERE id=? AND campus=?').bind(b.jobId,campus.id).first();
 if(!raw)return error('Opportunity not found.',404);
 const job=parse(raw),partner=await employer(db,raw.partner,campus.id);
 if(!partner)return error('Employer opportunity no longer available.',409);
 if(b.action==='publish'||b.action==='archive'){
  if(c.kind!=='staff'||!oneManagers.includes(c.role))return error('Campus management review required.',403);
  if(b.confirmed!==true)return error('Confirm that you reviewed the actual employer opportunity and application link.');
  if(b.action==='publish'&&(job.status!=='Draft'||job.expires<date))return error('Only current drafts can be published.',409);
  if(b.action==='archive'&&!['Draft','Published'].includes(job.status))return error('Opportunity already archived.',409);
  if(!changed(await db.prepare('UPDATE academy_one_jobs SET status=?,updated_at=? WHERE id=? AND status=?').bind(b.action==='publish'?'Published':'Archived',now,job.id,job.status).run()))return error('Opportunity changed, refresh.',409);
  await audit(db,partner.id,'Employer opportunity '+b.action,actor,job.id);return response({saved:true});
 }
 if(b.action==='interest'||b.action==='withdraw'){
  if(c.kind!=='student')return error('Student sign-in required.',403);
  if(b.action==='interest'){
   if(c.student.status!=='Graduated'||job.status!=='Published'||job.expires<date||b.confirmed!==true||!c.student.email)return error('A recorded graduation, current opportunity and explicit contact-sharing consent are required.',409);
   // Sharing goes only to this named employer after school review. A withdrawn request
   // may be resubmitted only through an explicit, new student consent.
   const id=crypto.randomUUID();
   const result=await db.prepare("INSERT INTO academy_one_referrals(id,job,campus,partner,student,status,consent_at) VALUES(?,?,?,?,?,'Pending',?) ON CONFLICT(job,student) DO UPDATE SET status='Pending',consent_at=excluded.consent_at,reviewed_at=NULL,reviewed_by=NULL WHERE academy_one_referrals.status IN ('Withdrawn','Declined')").bind(id,job.id,campus.id,partner.id,c.student.id,now).run();
   if(!changed(result))return error('Interest is already pending or approved.',409);
  }else if(!changed(await db.prepare("UPDATE academy_one_referrals SET status='Withdrawn' WHERE job=? AND student=? AND campus=? AND status IN ('Pending','Approved')").bind(job.id,c.student.id,campus.id).run()))return error('No active interest to withdraw.',409);
  await audit(db,c.student.id,'Graduate employer contact '+b.action,actor,job.id);return response({saved:true});
 }
 if(['approve-referral','decline-referral'].includes(b.action)){
  if(c.kind!=='staff'||!oneManagers.includes(c.role)||b.confirmed!==true)return error('Campus management and explicit review required.',403);
  const ref:any=await db.prepare("SELECT * FROM academy_one_referrals WHERE id=? AND job=? AND campus=? AND partner=? AND status='Pending'").bind(b.referralId,job.id,campus.id,partner.id).first();
  if(!ref)return error('Pending referral unavailable.',409);
  const s=await record(db,ref.student,'students');
  if(!s||s.status!=='Graduated'||s.campusId!==campus.id||!s.email||job.status!=='Published'||job.expires<date)return error('Graduate, campus and current published opportunity required.',409);
  if(!changed(await db.prepare("UPDATE academy_one_referrals SET status=?,reviewed_at=?,reviewed_by=? WHERE id=? AND status='Pending'").bind(b.action==='approve-referral'?'Approved':'Declined',now,actor,ref.id).run()))return error('Consent changed.',409);
  await audit(db,s.id,'Employer contact referral '+b.action,actor,job.id);return response({saved:true});
 }
 return error('Unsupported career action.');
 }catch{return error('Career action could not be saved. Refresh before retrying.',409);}
}
