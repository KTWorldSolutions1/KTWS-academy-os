import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {database} from '../../../lib/storage';
import {candidate,localDay,outreachRoles,outreachManagers,responseId,responses,saveCandidate,writeOutreach} from '../../../lib/outreach';
const json=(value:any,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function context(req:Request){
 const access=await getWorkspaceAccess();if(!access)return {error:json({error:'Sign in required'},401)};
 if(!outreachRoles.includes(access.role))return {error:json({error:'Outreach calendar access required'},403)};
 const campusId=new URL(req.url).searchParams.get('campusId')||'';
 if(!campusId||(!['Owner','Regional admin'].includes(access.role)&&!access.campusIds.includes(campusId)))return {error:json({error:'Choose an authorized campus'},403)};
 const db=database(),row=await db.prepare("SELECT payload FROM records WHERE owner='academy-owner' AND kind='campuses' AND id=?").bind(campusId).first();
 if(!row||JSON.parse(row.payload).status!=='Active')return {error:json({error:'Choose an active campus'},404)};
 return {db,access,campusId};
}
export async function GET(req:Request){
 const ctx=await context(req);if(ctx.error)return ctx.error;
 const {db,access,campusId}=ctx;const rows=await db.prepare("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND kind IN ('outreach-events','outreach-responses','outreach-scans') AND json_extract(payload,'$.campusId')=?").bind(campusId).all();
 const data=rows.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,revision:r.revision})),actor=access.employeeId||access.user.userId;
 const today=localDay();
 const events=data.filter((r:any)=>r.kind==='outreach-events'&&r.endDate>=today).sort((a:any,b:any)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,300).map((e:any)=>({...e,responses:data.filter((r:any)=>r.kind==='outreach-responses'&&(r.outreachEventId||r.eventId)===e.id).map((r:any)=>({name:r.respondent,status:r.status,mine:r.actor===actor}))}));
 const scan=data.filter((r:any)=>r.kind==='outreach-scans').sort((a:any,b:any)=>b.date.localeCompare(a.date))[0];
 return json({events,scan:scan?{date:scan.date,checks:scan.checks}:null});
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Invalid origin'},403);
 const ctx=await context(req);if(ctx.error)return ctx.error;
 const {db,access,campusId}=ctx;
 const b=await req.json().catch(()=>null),at=new Date().toISOString();
 if(b?.action==='research'){
  if(!outreachManagers.includes(access.role))return json({error:'Management review required'},403);
  if(typeof b.id!=='string'||b.verified!=='yes')return json({error:'Verify organizer details first.'},400);
  const row=await db.prepare("SELECT payload,revision FROM records WHERE owner=? AND kind='enterprise-work' AND id=?").bind(access.scope,b.id).first() as any;
  const item=row&&JSON.parse(row.payload);
  if(!item||item.campusId!==campusId||!(item.section==='research'&&['Community opportunity','Recruitment event'].includes(item.workType)||item.section==='catalyst'&&item.workType==='Community outreach'&&item.origin==='External source')||item.status!=='Complete'||!item.reviewedAt||b.revision!==row.revision)return json({error:'Choose a current reviewed campus opportunity.'},409);
  const event=candidate({name:item.name,sourceUrl:item.sourceUrl,location:b.location,date:b.date,start:b.start,end:b.end,description:'Reviewed campus opportunity. Confirm with the organizer before attending.'});
  if(!event||event.date<localDay())return json({error:'Choose a valid upcoming event and time range.'},400);
  if(!await saveCandidate(db,campusId,event,access.user.email,at))return json({error:'This event is already saved'},409);
  return json({ok:true});
 }
 if(b?.action==='add'){
  if(!outreachManagers.includes(access.role))return json({error:'Management approval required to add an event'},403);
  const event=candidate(b.event);if(!event||event.date<localDay())return json({error:'Enter an upcoming event with an organizer link, date, location and both times (or neither)'},400);
  if(!await saveCandidate(db,campusId,event,access.user.email,at))return json({error:'This event is already saved'},409);
  return json({ok:true});
 }
 if(b?.action==='respond'){
  if(!responses.includes(b.status)||typeof b.eventId!=='string')return json({error:'Choose an event and response'},400);
  const row=await db.prepare("SELECT payload FROM records WHERE owner='academy-owner' AND kind='outreach-events' AND id=? AND json_extract(payload,'$.campusId')=?").bind(b.eventId,campusId).first();
  if(!row||JSON.parse(row.payload).endDate<localDay())return json({error:'Choose a current event in this campus'},404);
  const actor=access.employeeId||access.user.userId,id=responseId(campusId,b.eventId,actor);
  let respondent='School owner';if(access.employeeId){const staff=await db.prepare("SELECT payload FROM records WHERE owner='academy-owner' AND kind='staff' AND id=?").bind(access.employeeId).first();if(!staff)return json({error:'Staff identity not found'},403);respondent=JSON.parse(staff.payload).name;}
  const existing=await db.prepare("SELECT revision FROM records WHERE owner='academy-owner' AND kind='outreach-responses' AND id=?").bind(id).first();
  const ok=await writeOutreach(db,{id,kind:'outreach-responses',name:'Community outreach response',status:b.status,campusId,outreachEventId:b.eventId,actor,respondent,respondedAt:at},access.user.email,at,Number(existing?.revision||0));
  return ok?json({ok:true}):json({error:'Response changed. Reload and try again.'},409);
 }
 return json({error:'Unknown action'},400);
}
