import {env as local} from '../../../lib/env';
import {env as cloud} from '../../../cloudflare/runtime';
import {getWorkspaceAccess} from '../../../lib/workspace-access';
import {INTEGRATION_CATALOG,integrationClientView} from '../../../lib/integration-catalog';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
export async function GET(){
 const access=await getWorkspaceAccess();if(!access)return Response.json({error:'Sign in required'},{status:401,headers});
 const c:any=cloud||{},l:any=local||{};
 const pick=(key:string)=>c[key]??l[key]??null;
 const basic={sms:!!(pick('TWILIO_ACCOUNT_SID')&&pick('TWILIO_AUTH_TOKEN')&&pick('TWILIO_FROM_NUMBER')),
  email:!!(pick('RESEND_API_KEY')&&pick('SCHOOL_EMAIL_FROM')),encryptedStorage:!!pick('RECORDS_ENCRYPTION_KEY'),
  ai:!!pick('OPENAI_API_KEY'),tpr:false,eSignature:false};
 if(!['Owner','Regional admin'].includes(access.role))return Response.json(basic,{headers});
 const allowed=new Set(['DB','BUCKET','TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM_NUMBER',
  'RESEND_API_KEY','SCHOOL_EMAIL_FROM','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_PAYMENTS_ENABLED',
  'M365_TENANT_ID','M365_CLIENT_ID','M365_CLIENT_SECRET','OPENAI_API_KEY']);
 const statuses:Record<string,unknown>={};for(const name of allowed)statuses[name]=name==='DB'||name==='BUCKET'?Boolean(pick(name)):name==='STRIPE_PAYMENTS_ENABLED'?String(pick(name)).toLowerCase()==='true':Boolean(pick(name));
 const connectors=INTEGRATION_CATALOG.map(row=>{
  if(row.id!=='fmcsa-tpr')return integrationClientView(row,statuses);
  const credentialStatus=providerKeys['fmcsa-tpr'].map(name=>({name,configured:Boolean(pick(name))}));
  const configured=credentialStatus.every(x=>x.configured);
  return {...row,configured,credentialStatus,status:configured?'Configured · transport unverified':'Manual handoff'};
 });
 return Response.json({...basic,integrations:connectors,notes:['Listed connectors are not installed in third-party accounts or connected automatically.',
 'Never enter vendor API secrets into a student profile or ordinary Academy OS form.',
 'Only school administrators with vendor authority can configure Cloudflare secrets/OAuth connections.',
 'Staging and demo records remain separate from production student information.']},{headers});
}

import {probe,providerKeys,type Service} from '../../../lib/provider-health';
export async function POST(req:Request){
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
 const access=await getWorkspaceAccess();
 if(!access)return reply({error:'Sign in required'},401);
 if(!['Owner','Regional admin'].includes(access.role)||req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'School leadership required'},403);
 const body:any=await req.json().catch(()=>null);
 if(typeof body?.service!=='string'||!Object.hasOwn(providerKeys,body.service))return reply({error:'Unsupported provider'},400);
 const result=await probe(body.service as Service,Object.fromEntries([...providerKeys[body.service as Service],'TPR_TEST_ACCEPTED','TPR_WEB_SERVICE_ENABLED'].map(k=>[k,cloud?.[k]??local?.[k]??''])));
 return reply({...result,checkedAt:new Date().toISOString()});
}
