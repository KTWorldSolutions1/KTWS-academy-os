import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {database} from '../../../lib/storage';
import {enterpriseManagers} from '../../../lib/academy-enterprise';

const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:Request){
 const access=await getWorkspaceAccess();
 if(!access)return reply({error:'Sign in required'},401);
 const campus=new URL(request.url).searchParams.get('campus');
 if(!campus||!enterpriseManagers.includes(access.role)||access.role==='Campus manager'&&!access.campusIds.includes(campus))return reply({error:'Campus management required'},403);
 try{
  const result=await database().prepare(`SELECT rule_id,rule_revision,issue,first_seen,last_seen,failed_checks,closed_at,resolution
   FROM flow_incidents WHERE owner=? AND campus=? ORDER BY (closed_at IS NULL) DESC,last_seen DESC LIMIT 100`).bind(access.scope,campus).all();
  return reply({incidents:result.results});
 }catch{return reply({error:'Rule history unavailable'},503)}
}
