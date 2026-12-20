import {getWorkspaceAccess,canRead,projectRecord} from '../../../lib/workspace-access';
import {campusAllowed} from '../../../lib/enterprise';
import {database} from '../../../lib/storage';
import {defaultPreferences,notificationCategories,connectedCategories,preferenceProblem,notificationCandidates,inQuietHours} from '../../../lib/notifications';
const json=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function context(){
 const access=await getWorkspaceAccess();if(!access)return null;
 const db=database(),raw:any=await db.prepare('SELECT id,kind,payload,revision FROM records WHERE owner=?').bind(access.scope).all();
 const all=raw.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));
 const records=all.filter((r:any)=>canRead(access.role,r.kind)&&campusAllowed(access.role,access.campusIds,r,all));
 const saved:any=await db.prepare('SELECT payload FROM academy_notification_preferences WHERE account_id=?').bind(access.user.userId).first();
 const preferences=saved?JSON.parse(saved.payload):defaultPreferences;
 return {access,db,records,preferences};
}
function visible(c:any,n:any){const r=c.records.find((r:any)=>r.id===n.record_id&&r.kind===n.record_kind&&r.campusId===n.campus_id);if(!r)return false;
 if(r.kind==='tasks'&&!['Owner','Regional admin','Campus manager'].includes(c.access.role))return c.records.some((s:any)=>s.kind==='staff'&&String(s.email||'').toLowerCase()===c.access.user.email.toLowerCase()&&r.assignedTo===s.id);
 return true;
}
export async function GET(){try{
 const c=await context();if(!c)return json({error:'Sign in with an active staff account'},401);
 const rows:any=await c.db.prepare('SELECT id,category,campus_id,record_id,record_kind,title,page,created_at,read_at FROM academy_notifications WHERE account_id=? ORDER BY created_at DESC LIMIT 200').bind(c.access.user.userId).all();
 const notifications=rows.results.filter((n:any)=>visible(c,n));
 return json({notifications,unread:notifications.filter((n:any)=>!n.read_at).length,preferences:c.preferences,categories:notificationCategories,connectedCategories,push:{configured:false,reason:'Device push delivery is not connected in this release. No device permission is requested.'},quietNow:inQuietHours(c.preferences,new Date())});
}catch{return json({error:'Notifications temporarily unavailable'},503);}}
export async function POST(req:Request){try{
 const c=await context();if(!c)return json({error:'Sign in with an active staff account'},401);
 if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Invalid origin'},403);
 const body:any=await req.json(),account=c.access.user.userId,now=new Date().toISOString();
 if(body.action==='preferences'){
  const issue=preferenceProblem(body.preferences);if(issue)return json({error:issue},400);
  const p=body.preferences,preferences={enabled:p.enabled,categories:p.categories,timeZone:p.timeZone,quietStart:p.quietStart,quietEnd:p.quietEnd,urgentBypass:p.urgentBypass};
  await c.db.prepare('INSERT INTO academy_notification_preferences(account_id,payload,updated_at) VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at').bind(account,JSON.stringify(preferences),now).run();return json({ok:true});
 }
 if(body.action==='read'||body.action==='unread'){
  if(typeof body.id!=='string'||body.id.length>100)return json({error:'Invalid notification'},400);
  const n:any=await c.db.prepare('SELECT * FROM academy_notifications WHERE id=? AND account_id=?').bind(body.id,account).first();
  if(!n||!visible(c,n))return json({error:'Notification unavailable'},404);
  await c.db.prepare('UPDATE academy_notifications SET read_at=? WHERE id=? AND account_id=?').bind(body.action==='read'?now:null,body.id,account).run();return json({ok:true});
 }
 if(body.action==='sync'){
  if(!c.preferences.enabled)return json({ok:true,created:0});
  const last:any=await c.db.prepare('SELECT synced_at FROM academy_notification_sync WHERE account_id=?').bind(account).first();
  if(last&&Date.parse(now)-Date.parse(last.synced_at)<60_000)return json({ok:true,throttled:true});
  // Staff identity is obtained from unprojected server records, never from a client-supplied ID.
  const staff=c.records.find((r:any)=>r.kind==='staff'&&String(r.email||'').toLowerCase()===c.access.user.email.toLowerCase());
  const day=new Date().toLocaleDateString('en-CA',{timeZone:c.preferences.timeZone});
  const candidates=notificationCandidates(c.records.map((r:any)=>projectRecord(r,c.access.role)),c.access.role,staff?.id,day).filter(n=>c.preferences.categories.includes(n.category));
  const statements=candidates.map(n=>c.db.prepare('INSERT OR IGNORE INTO academy_notifications(id,account_id,event_key,category,campus_id,record_id,record_kind,title,page,created_at,delivery_status) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),account,n.key,n.category,n.campusId,n.recordId,n.recordKind,n.title,n.page,now,'in-app'));
  statements.push(c.db.prepare('INSERT INTO academy_notification_sync(account_id,synced_at) VALUES(?,?) ON CONFLICT(account_id) DO UPDATE SET synced_at=excluded.synced_at').bind(account,now));
  await c.db.batch(statements);return json({ok:true});
 }
 return json({error:'Unknown notification action'},400);
}catch{return json({error:'Notification update failed; retry when connected'},503);}}
