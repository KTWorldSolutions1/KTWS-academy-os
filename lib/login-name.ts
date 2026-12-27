// A login name is an alias only. Access still comes from the linked school identity.
export function loginStem(name:string){
 const parts=name.normalize('NFKD').toLowerCase().split(/\s+/).map(v=>v.replace(/[^a-z0-9]/g,'')).filter(Boolean);
 return [parts[0]||'user',parts.length>1?parts.at(-1)![0]:''];
}
export async function loginName(db:any,name:string,account:string){
 const found=await db.prepare('SELECT username FROM login_names WHERE account=?').bind(account).first();
 if(found)return found.username as string;
 const [first,last]=loginStem(name);
 const rows=await db.prepare('SELECT username FROM login_names WHERE username LIKE ?').bind(first+'%').all();
 const taken=new Set(rows.results.map((r:any)=>r.username));
 if(!taken.has(first))return first;
 let next=first+last;
 for(let i=2;taken.has(next);i++)next=first+last+i;
 return next;
}
export function aliasStatement(db:any,username:string,account:string){
 return db.prepare('INSERT INTO login_names(username,account) VALUES(?,?) ON CONFLICT(account) DO NOTHING').bind(username,account);
}

export async function manageStaffLogin(req:Request,access:any,db:any){
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(access?.role!=='Owner')return reply({error:'Owner access required'},403);
 const rows=(await db.prepare(`SELECT r.id staffId,a.id account,a.active,a.password IS NOT NULL activated,n.username,
  json_extract(r.payload,'$.accessRole') role,
  (SELECT MAX(expires) FROM activations WHERE account=a.id) expires
  FROM records r JOIN accounts a ON (a.email='staff:'||r.id OR (instr(a.email,'@')>0 AND lower(a.email)=lower(json_extract(r.payload,'$.email'))))
  LEFT JOIN login_names n ON n.account=a.id
  WHERE r.kind='staff' AND r.owner='academy-owner' AND json_extract(r.payload,'$.status')='Active'`).all()).results;
 if(req.method==='GET')return reply(Object.fromEntries(rows.map((r:any)=>[r.staffId,{
  username:r.username,state:!r.active?'Suspended':r.activated?'Activated':r.expires>Date.now()?'Awaiting activation':'Invitation expired'
 }])));
 if(req.method!=='POST')return reply({error:'Unsupported operation'},405);
 const body:any=await req.json();
 const row=rows.find((r:any)=>r.staffId===body.staffId);
 if(!row||!row.active||row.role==='School owner'||row.account===access.user.userId||/^(academy-owner|student-|external-)/.test(row.account)||
 rows.filter((r:any)=>r.account===row.account||r.staffId===row.staffId).length!==1||
 !['Unlock','Suspend'].includes(body.action))return reply({error:'Review the employee identity and current access.'},409);
 const id=row.account;
 const updates=body.action==='Suspend'?[
  db.prepare('UPDATE accounts SET active=0 WHERE id=?').bind(id),
  db.prepare('DELETE FROM sessions WHERE account=?').bind(id),
  db.prepare('DELETE FROM activations WHERE account=?').bind(id)
 ]:[db.prepare('INSERT INTO login_unlock(account,version) VALUES(?,1) ON CONFLICT(account) DO UPDATE SET version=version+1').bind(id)];
 await db.batch([...updates,db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES(?,'academy-owner',?,?,?,?,?)")
  .bind(crypto.randomUUID(),row.staffId,body.action+' employee login',new Date().toISOString(),JSON.stringify({account:id}),access.user.email)]);
 return reply({ok:true});
}
