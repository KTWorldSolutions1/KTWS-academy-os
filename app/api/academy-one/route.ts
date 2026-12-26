import {watch} from './watch';
import {runCommand} from "./commands";
import {self} from '../student/route';
import {POST as saveRecords} from '../records/route';
import {database} from '../../../lib/storage';
import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {campusAllowed} from '../../../lib/enterprise';
import {activeSessions,type RecordData as R} from '../../../lib/training';
import {publishedRotationDays} from '../../../lib/group-plan';
import {instructorCredentialWarnings} from '../../../lib/staff-credentials';
import {sameDayVehicleCheck,unresolvedVehicleDefects} from '../../../lib/training-dispatch';
import {campusZone,timedLog,conflictingLog,logModes,careerStages,goalOptions,oneManagers,oneReviewers,oneCommunicators,oneCareerStaff,oneMessageText,type OneEvent} from '../../../lib/academy-one';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const respond=(data:any,status=200)=>Response.json(data,{status,headers});
const fail=(error:string,status=400)=>respond({error},status);
const changed=(r:any)=>Number(r.meta?.changes??r.changes??0)>0;
const safeId=(id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=100;
const decode=(r:any):OneEvent=>({...r,payload:JSON.parse(r.payload)});
const publicEvent=(r:OneEvent)=>({id:r.id,student:r.student,kind:r.kind,status:r.status,created_at:r.created_at,updated_at:r.updated_at,payload:r.payload,revision:r.revision});
async function row(db:any,id:string,kind:string):Promise<R|null>{const found:any=await db.prepare("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND id=? AND kind=?").bind(id,kind).first();return found?{...JSON.parse(found.payload),id:found.id,kind:found.kind,revision:found.revision}:null;}
async function campusRows(db:any,campus:string):Promise<R[]>{const r:any=await db.prepare("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND (id=? OR json_extract(payload,'$.campusId')=? OR kind='staff')").bind(campus,campus).all();return r.results.map((x:any)=>({...JSON.parse(x.payload),id:x.id,kind:x.kind,revision:x.revision}));}
async function audit(db:any,id:string,action:string,actor:string,campus:string,student:string){await db.prepare('INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'academy-owner',student,action,new Date().toISOString(),JSON.stringify({activityId:id,campus}),actor).run();}
async function add(db:any,campus:string,student:string,kind:string,status:string,payload:any,actor:string){
 const id=crypto.randomUUID(),now=new Date().toISOString();
 await db.prepare('INSERT INTO academy_one_events(id,campus,student,kind,status,payload,actor,created_at,updated_at,revision) VALUES(?,?,?,?,?,?,?,?,?,1)').bind(id,campus,student,kind,status,JSON.stringify(payload),actor,now,now).run();
 return id;
}
async function update(db:any,e:OneEvent,status:string,payload:any){
 return changed(await db.prepare('UPDATE academy_one_events SET status=?,payload=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND status=?').bind(status,JSON.stringify(payload),new Date().toISOString(),e.id,e.revision,e.status).run());
}
async function event(db:any,id:string,campus:string,student?:string):Promise<OneEvent|null>{
 if(!safeId(id))return null;
 const r:any=await db.prepare("SELECT * FROM academy_one_events WHERE id=? AND campus=?"+(student?' AND student=?':'')).bind(id,campus,...(student?[student]:[])).first();
 return r?decode(r):null;
}
async function staffAccess(req:Request,body?:any){
 const access=await getWorkspaceAccess();if(!access)return null;
 const id=body?.campusId||new URL(req.url).searchParams.get('campus');
 if(!safeId(id))return null;
 const db=database(),campus=await row(db,id,'campuses');
 if(!campus||campus.status!=='Active'||!campusAllowed(access.role,access.campusIds,campus,[]))return null;
 return {access,db,campus};
}
export async function GET(req:Request){
 try{
 const own=await self();
 if(own){
  const result:any=await own.db.prepare("SELECT * FROM academy_one_events WHERE campus=? AND student=? ORDER BY created_at DESC LIMIT 250").bind(own.campus.id,own.student.id).all();
  // The active clock must be recoverable regardless of list size.
  const running:any=await own.db.prepare("SELECT * FROM academy_one_events WHERE campus=? AND student=? AND kind='log' AND status='Running'").bind(own.campus.id,own.student.id).first();
  const items=result.results.map(decode);if(running&&!items.some((x:OneEvent)=>x.id===running.id))items.unshift(decode(running));
  return respond({timeZone:campusZone(own.campus),events:items.map(publicEvent)});
 }
 const ctx=await staffAccess(req);if(!ctx)return fail('Sign in and select an authorized campus.',403);
 const {db,access,campus}=ctx;
 const queries=[];
 if(oneReviewers.includes(access.role))queries.push(db.prepare("SELECT * FROM academy_one_events WHERE campus=? AND kind='log' AND status IN ('Running','Pending','Reviewing','Needs correction') ORDER BY created_at ASC LIMIT 600").bind(campus.id).all());
 if(oneCommunicators.includes(access.role))queries.push(db.prepare("SELECT * FROM academy_one_events WHERE campus=? AND kind IN ('message','ack') ORDER BY CASE WHEN kind='message' AND status='Unread' THEN 0 ELSE 1 END,created_at DESC LIMIT 600").bind(campus.id).all());
 if(oneCareerStaff.includes(access.role))queries.push(db.prepare("SELECT * FROM academy_one_events WHERE campus=? AND kind='application' AND json_extract(payload,'$.share')=1 ORDER BY created_at DESC LIMIT 600").bind(campus.id).all());
 const data=(await Promise.all(queries)).flatMap((result:any)=>result.results.map(decode));
 // Exclude former campus accounts and withdrawn students from operational actions.
 const records=await campusRows(db,campus.id),students=new Set(records.filter(r=>r.kind==='students'&&r.campusId===campus.id&&r.status!=='Withdrawn').map(r=>r.id));
 const accounts:any=oneCommunicators.includes(access.role)?await db.prepare('SELECT student FROM student_accounts WHERE campus=? AND active=1').bind(campus.id).all():{results:[]};
 return respond({timeZone:campusZone(campus),events:data.filter((e:OneEvent)=>students.has(e.student)).map(publicEvent),portalStudents:accounts.results.map((x:any)=>x.student).filter((id:string)=>students.has(id))});
 }catch{return fail('Academy One is temporarily unavailable. Please refresh.',503);}
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return fail('Invalid origin',403);
 let b:any;try{const raw=await req.text();if(raw.length>8000)return fail('Request too large',413);b=JSON.parse(raw);}catch{return fail('Invalid request');}
 try{
 const own=await self();
 if(own){
  const {db,student,campus,user}=own,actor=user.email,now=new Date().toISOString();
  const zone=campusZone(campus),action=b.action;let id='';
  if(action==='accountability')return await watch(own,b,[]);
  if(action==='start'){
   if(!logModes.includes(b.mode))return fail('Choose a supported activity.');
   if(student.status==='Graduated'&&!['Lunch / break','Off duty'].includes(b.mode)){
    const rows=await campusRows(db,campus.id);
    const date=new Date().toLocaleDateString('en-CA',{timeZone:zone});
    if(!publishedRotationDays(rows).some(r=>r.campusId===campus.id&&r.date===date&&r.blocks?.some((slot:any)=>slot.studentIds?.includes(student.id))))return fail('Returning graduates need a published supplemental training block.',409);
   }
   const existing:any=await db.prepare("SELECT id FROM academy_one_events WHERE campus=? AND student=? AND kind='log' AND status='Running'").bind(campus.id,student.id).first();
   if(existing)return fail('Finish the running activity before starting another.',409);
   id=await add(db,campus.id,student.id,'log','Running',{mode:b.mode,startedAt:now,zone},actor);
  }else if(action==='stop'){
   const e=await event(db,b.id,campus.id,student.id);if(!e||e.kind!=='log'||e.status!=='Running')return fail('No matching running activity.',409);
   const log=timedLog(e.payload.startedAt,now,e.payload.zone,e.payload.mode);
   // Always close the timer even if the window requires manual review.
   if(!await update(db,e,'error'in log?'Needs correction':log.off?'Excluded':'Pending',{...e.payload,endedAt:now,window:log}))return fail('Log changed. Refresh.',409);
   id=e.id;
  }else if(action==='goal'){
   if(!goalOptions.includes(b.goal))return fail('Choose a weekly goal.');
   id=await add(db,campus.id,student.id,'goal','Open',{goal:b.goal},actor);
  }else if(action==='goal-done'){
   const e=await event(db,b.id,campus.id,student.id);if(!e||e.kind!=='goal'||e.status!=='Open')return fail('Goal unavailable',409);
   if(!await update(db,e,'Done',e.payload))return fail('Goal changed',409);id=e.id;
  }else if(action==='application'){
   const employer=oneMessageText(b.employer,120);if(!employer||!careerStages.includes(b.stage))return fail('Enter an employer and application stage.');
   id=await add(db,campus.id,student.id,'application','Tracked',{employer,stage:b.stage,share:b.share===true},actor);
  }else if(action==='application-update'){
   const e=await event(db,b.id,campus.id,student.id);if(!e||e.kind!=='application'||!careerStages.includes(b.stage))return fail('Application unavailable',409);
   if(!await update(db,e,'Tracked',{...e.payload,stage:b.stage,share:b.share===true}))return fail('Application changed',409);id=e.id;
  }else if(action==='message'){
   const text=oneMessageText(b.text);if(!text)return fail('Enter a school-related message, at most 1,000 characters.');
   id=await add(db,campus.id,student.id,'message','Unread',{text,direction:'Student to school'},actor);
  }else if(action==='message-read'){
   const e=await event(db,b.id,campus.id,student.id);if(!e||e.kind!=='message'||e.payload.direction!=='School to student')return fail('Message unavailable',404);
   if(e.status==='Read')return respond({saved:true});if(!await update(db,e,'Read',e.payload))return fail('Message changed',409);id=e.id;
  }else if(action==='ack'){
   if(!safeId(b.rotationId))return fail('Select the published rotation.');
   const records=await campusRows(db,campus.id);
   const plan=publishedRotationDays(records).find(r=>r.id===b.rotationId&&r.campusId===campus.id&&Number(r.revision||0)===Number(b.revision)&&(r.fullDay?.includes(student.id)||r.blocks?.some((s:any)=>s.studentIds?.includes(student.id))));
   if(!plan)return fail('This rotation changed or is unavailable. Refresh your schedule.',409);
   const prior:any=await db.prepare("SELECT id FROM academy_one_events WHERE campus=? AND student=? AND kind='ack' AND json_extract(payload,'$.rotationId')=? AND json_extract(payload,'$.revision')=?").bind(campus.id,student.id,plan.id,Number(plan.revision||0)).first();
   if(prior)return respond({saved:true,id:prior.id});
   id=await add(db,campus.id,student.id,'ack','Acknowledged',{rotationId:plan.id,date:plan.date,revision:Number(plan.revision||0)},actor);
  }else return fail('Unsupported student action');
  await audit(db,id,'Academy One student '+action,actor,campus.id,student.id);
  return respond({saved:true,id});
 }
 const ctx=await staffAccess(req,b);if(!ctx)return fail('Campus access denied.',403);
 const {access,db,campus}=ctx,actor=access.user.email,now=new Date().toISOString();
 if(b.action==='accountability')return await watch(ctx,b,await campusRows(db,campus.id));
 if(b.action==='command')return await runCommand(req,b,ctx,await campusRows(db,campus.id));
 if(b.action==='reply'){
  if(!oneCommunicators.includes(access.role))return fail('Messaging authorization required.',403);
  const students=Array.isArray(b.studentIds)?[...new Set(b.studentIds)]:[b.studentId],text=oneMessageText(b.text);
  if(!text||!students.length||students.length>60||!students.every(safeId))return fail('Choose up to 60 campus students and a message under 1,000 characters.');
  const records=await campusRows(db,campus.id);
  if(students.some(s=>!records.some(r=>r.kind==='students'&&r.id===s&&r.campusId===campus.id&&r.status!=='Withdrawn')))return fail('Every recipient must be an accessible campus student.',403);
  const accounts:any=await db.prepare('SELECT student FROM student_accounts WHERE campus=? AND active=1').bind(campus.id).all(),enabled=new Set(accounts.results.map((x:any)=>x.student));
  if(students.some(s=>!enabled.has(s)))return fail('Every recipient needs an active student portal account. Use existing consent-controlled communications for other students.',409);
  const prepared=students.map(s=>({id:crypto.randomUUID(),student:s}));
  await db.batch(prepared.map(s=>db.prepare('INSERT INTO academy_one_events(id,campus,student,kind,status,payload,actor,created_at,updated_at,revision) VALUES(?,?,?,?,?,?,?,?,?,1)').bind(s.id,campus.id,s.student,'message','Unread',JSON.stringify({text,direction:'School to student'}),actor,now,now)));
  for(const s of prepared)await audit(db,s.id,'Academy One portal message queued',actor,campus.id,s.student as string);
  return respond({saved:true,count:prepared.length});
 }
 const e=await event(db,b.id,campus.id);if(!e)return fail('Activity not found.',404);
 const student=await row(db,e.student,'students');if(!student||student.campusId!==campus.id||student.status==='Withdrawn')return fail('Student no longer belongs to this campus.',409);
 if(b.action==='message-read'){
  if(!oneCommunicators.includes(access.role)||e.kind!=='message'||e.payload.direction!=='Student to school')return fail('Message authorization required.',403);
  if(e.status==='Read')return respond({saved:true});if(!await update(db,e,'Read',e.payload))return fail('Message changed.',409);
 }else if(['reject','approve'].includes(b.action)){
  if(!oneReviewers.includes(access.role)||e.kind!=='log'||!['Pending','Reviewing','Needs correction'].includes(e.status))return fail('A pending log and instructional authorization are required.',403);
  const note=oneMessageText(b.note,500);if(!note||b.confirmed!==true)return fail('Confirm your evidence review and enter a short explanation.');
  if(e.status==='Reviewing'&&Date.now()-Date.parse(e.updated_at)<300000)return fail('Another reviewer is saving this log; refresh in a few minutes.',409);
  const sessionId='one-log:'+e.id,existing=(student.sessions||[]).find((s:any)=>s.id===sessionId);
  if(existing){
   if(!await update(db,e,'Credited',{...e.payload,sessionId,reviewNote:'Linked to existing saved session',reviewedAt:now}))return fail('Log changed. Refresh.',409);
   return respond({saved:true,credited:true});
  }
  if(b.action==='reject'){
   if(!await update(db,e,'Rejected',{...e.payload,reviewNote:note,reviewedAt:now}))return fail('Log changed. Refresh.',409);
  }else{
   const records=await campusRows(db,campus.id),window=timedLog(e.payload.startedAt,e.payload.endedAt,e.payload.zone,e.payload.mode);
   if('error'in window||window.off||window.hours<=0)return fail('This activity is not creditable training.');
   const instructor=records.find(r=>r.kind==='staff'&&r.id===b.instructorId&&r.status==='Active'&&r.campusIds?.includes(campus.id)&&['Instructor','Campus manager'].includes(r.accessRole));
   if(!instructor||(access.role==='Instructor'&&access.employeeId!==instructor.id))return fail('Select the authorized instructor who actually supervised the activity.',403);
   if(instructorCredentialWarnings(records,instructor.id,campus.id,window.date).length||instructor.expiry&&instructor.expiry<window.date)return fail('Recorded instructor credential requires review.',409);
   if(conflictingLog(student,window))return fail('An existing dated or overlapping attendance record needs reconciliation. Do not add duplicate credit.',409);
   if(student.startDate&&window.date<student.startDate)return fail('Training predates this enrollment.',409);
   if(window.phase!=='Classroom'){
    const lesson=records.find(r=>r.kind==='training-assignments'&&r.campusId===campus.id&&r.studentId===student.id&&r.employeeId===instructor.id&&r.date===window.date&&r.phase===window.phase&&['Confirmed','Completed'].includes(r.status)&&r.start<=window.start&&r.end>=window.end&&r.unitId);
    if(!lesson||!sameDayVehicleCheck(lesson,records)||unresolvedVehicleDefects(records,lesson.unitId).some(d=>d.date<=window.date))return fail('Yard/road credit requires the matching confirmed lesson, supervising instructor and recorded vehicle safety check. Use the existing evidence-review workflow if the group log needs reconciliation.',409);
   }
   if(!await update(db,e,'Reviewing',e.payload))return fail('Another reviewer changed the log.',409);
   const claimed={...e,status:'Reviewing',revision:e.revision+1};
   const session={id:sessionId,date:window.date,phase:window.phase,start:window.start,end:window.end,breakMinutes:0,hours:window.hours,attendance:'Present',mode:window.mode,studentOperatedVehicle:window.mode==='Student driving',nightDrivingHours:0,notes:'Academy One student timer; verified by the school. '+note,instructor:instructor.name,createdAt:now};
   // Do not bypass the canonical guarded records route; it performs closure,
   // transfer, overlap, history, permission and revision checks and audit.
   const result=await saveRecords(new Request(new URL('/api/records',req.url),{method:'POST',headers:{'Content-Type':'application/json',Origin:new URL(req.url).origin},body:JSON.stringify({records:[{...student,sessions:[...(student.sessions||[]),session]}]})}));
   if(!result.ok){await update(db,claimed,'Pending',e.payload);const error=await result.json().catch(()=>({error:'Training record could not be saved.'}));return fail(error.error||'Training record could not be saved.',result.status);}
   if(!await update(db,claimed,'Credited',{...e.payload,sessionId,window,reviewNote:note,reviewedAt:now}))return fail('Attendance saved. Refresh the review queue to reconcile its status; do not re-enter the hours.',409);
  }
 }else return fail('Unsupported staff action.');
 await audit(db,e.id,'Academy One staff '+b.action,actor,campus.id,student.id);
 return respond({saved:true});
 }catch{return fail('Unable to save Academy One activity. Refresh before trying again.',409);}
}
