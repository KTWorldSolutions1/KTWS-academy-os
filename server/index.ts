import {resource} from '../server/resources';
import {loginName,aliasStatement,manageStaffLogin} from '../lib/login-name';
import * as flowIncidents from '../app/api/flow-incidents/route';
import * as staffLearning from '../app/api/staff-learning/route';
import * as intelligenceActions from '../app/api/intelligence-actions/route';
import * as campusIntelligence from '../app/api/campus-intelligence/route';
import * as notifications from '../app/api/notifications/route';
import {emailAccountInvite} from '../lib/account-invite-email';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {identity} from './context';
import {sql,database} from '../lib/storage';
import * as timeclock from '../app/api/timeclock/route';
import * as corrections from '../app/api/punch-corrections/route';
import * as payrollReport from '../app/api/payroll-report/route';
import {authenticate,activate,activation,sessionUser,sessionCookie,allowedOrigin,digest} from './auth';
import {getWorkspaceAccess,uniqueActiveEmployee} from '../lib/workspace-access';
import * as records from '../app/api/records/route';
import * as files from '../app/api/files/route';
import * as communications from '../app/api/communications/route';
import * as teamChat from '../app/api/team-chat/route';
import * as communicationBatch from '../app/api/communications/batch/route';
import * as outreach from '../app/api/outreach/route';
import * as calendarExport from '../app/api/calendar/export/route';
import * as integrations from '../app/api/integrations/route';
import * as ai from '../app/api/ai/route';
import * as readiness from '../app/api/readiness/route';
import * as diagnostics from '../app/api/diagnostics/route';
import * as changePassword from '../app/api/password/route';
import * as partnerPortal from '../app/api/partner/route';
import * as studentPortal from '../app/api/student/route';
import * as academyOne from '../app/api/academy-one/route';
import * as careerOne from '../app/api/career-one/route';
import * as studentPhoto from '../app/api/student/photo/route';
import * as demoFeedback from '../app/api/demo-feedback/route';
import * as studentDocumentRequests from '../app/api/student/requests/route';
import * as studentExams from '../app/api/student/exams/route';
import * as complianceRoster from '../app/api/compliance/roster/route';
import * as billing from '../app/api/billing/route';
import * as billingWebhook from '../app/api/billing/webhook/route';
import * as studentBilling from '../app/api/student/billing/route';
import * as employeeOnboarding from '../app/api/employee-onboarding/route';
import * as onboardingPortal from '../app/api/employee-onboarding/portal';
import * as onboardingDocuments from '../app/api/employee-onboarding/documents';
export async function handle(req:Request,ip='local'):Promise<Response>{const url=new URL(req.url);if(req.method==='POST'&&url.pathname!=='/api/billing/webhook'&&!allowedOrigin(req))return Response.json({error:'Invalid origin'},{status:403});
 if(url.pathname==='/api/auth/login'&&req.method==='POST')return authenticate(req,ip);
 if(url.pathname==='/api/auth/activate'&&req.method==='POST')return activate(req,ip);
 if(url.pathname==='/api/auth/logout'&&req.method==='POST'){const raw=req.headers.get('cookie')?.match(/(?:^|;\s*)academy_session=([^;]+)/)?.[1];if(raw)sql.prepare('DELETE FROM sessions WHERE token = ?').run(digest(raw));return Response.json({ok:true},{headers:{'Set-Cookie':sessionCookie('',0)}});}
 return identity.run(sessionUser(req)||undefined as any,async()=>{const access=await getWorkspaceAccess();if(url.pathname.startsWith('/api/resources/'))return resource(req,access?.role||((await studentPortal.self())?'Student':identity.getStore()?'denied':undefined));if(url.pathname==='/api/auth/me')return access?Response.json({email:access.user.email,role:access.role}):Response.json({error:'Sign in required'},{status:401});
 if(url.pathname==='/api/accounts/manage')return manageStaffLogin(req,access,database());
 if(url.pathname==='/api/accounts/invite'&&req.method==='POST'){if(access?.role!=='Owner')return Response.json({error:'Owner access required'},{status:403});const b:any=await req.json();const row:any=sql.prepare("SELECT payload FROM records WHERE id=? AND owner='academy-owner' AND kind='staff'").get(b.staffId);const staff=row?JSON.parse(row.payload):null;
 if(!staff||staff.id!==b.staffId||staff.status!=='Active'||!staff.accessRole||(!staff.campusIds?.length&&staff.accessRole!=='School owner'))return Response.json({error:'Check the active employee, role and campuses.'},{status:400});
 const contact=String(staff.email||'').trim().toLowerCase();
 if(contact&&!/^\S+@\S+\.\S+$/.test(contact))return Response.json({error:'Correct or remove the invalid email.'},{status:400});
 const key='staff:'+staff.id;
 const store=database();
 const existing=await store.prepare("SELECT id,email,password,active FROM accounts WHERE email=? OR (length(?)>0 AND lower(email)=?) OR id IN (SELECT json_extract(payload,'$.account') FROM audit WHERE record_id=? AND action='Employee login created' AND owner='academy-owner') LIMIT 2").bind(key,contact,contact,staff.id).all();
 let account=existing.results[0];
 const email=account?.email||contact||key;
 if(existing.results.length>1||!([key,contact].includes(email))||(await uniqueActiveEmployee(email))?.id!==staff.id)return Response.json({error:'Resolve conflicting staff identities before invitation.'},{status:409});
 if(email===key&&(b.delivery==='Email'||staff.accessRole==='School owner'))return Response.json({error:'Use private activation for non-owner username accounts.'},{status:400});
 if(account&&(!account.active||/^(external|student)-/.test(account.id)))return Response.json({error:'Resolve account eligibility before staff activation.'},{status:409});
 if(account?.id==='academy-owner')return Response.json({error:'Owner account cannot be reset through employee setup.'},{status:400});if(b.delivery==='Email'){if(b.confirmSend!==true)return Response.json({error:'Confirm invitation delivery.'},{status:400});if(!process.env.RESEND_API_KEY||!process.env.SCHOOL_EMAIL_FROM)return Response.json({error:'School email service is not configured. No invitation was issued.'},{status:503});if(account?.password)return Response.json({error:'This account is already activated. Use the existing sign-in or authorized password reset workflow.'},{status:409});}const db=database();
 if(account&&b.createOnly===true)return Response.json({error:'An account already exists.'},{status:409});
 const accountId=account?.id||crypto.randomUUID();
 const username=await loginName(db,staff.name,accountId);
 const alias=aliasStatement(db,username,accountId);
 if(!account){
  await db.batch([db.prepare('INSERT INTO accounts(id,email) VALUES(?,?)').bind(accountId,email),alias,
   db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES(?,'academy-owner',?,?,?,?,?)")
    .bind(crypto.randomUUID(),b.staffId,'Employee login created',new Date().toISOString(),JSON.stringify({account:accountId,username}),access.user.email)]);
  account={id:accountId};
 }else await alias.run();
 const link=new URL('/activate',process.env.PUBLIC_ORIGIN||url.origin).href+'#token='+activation(account.id);if(b.delivery==='Email')return emailAccountInvite(process.env,email,link);return Response.json({link,username,expiresMinutes:30},{headers:{'Cache-Control':'no-store'}});}
 const routes:any={'/api/payroll-report':payrollReport,'/api/punch-corrections':corrections,'/api/timeclock':timeclock,'/api/intelligence-actions':intelligenceActions,'/api/campus-intelligence':campusIntelligence,'/api/notifications':notifications,'/api/demo-feedback':demoFeedback,'/api/student/photo':studentPhoto,'/api/records':records,'/api/files':files,'/api/team-chat':teamChat,'/api/communications':communications,'/api/communications/batch':communicationBatch,'/api/outreach':outreach,'/api/calendar/export':calendarExport,'/api/flow-incidents':flowIncidents,'/api/staff-learning':staffLearning,'/api/integrations':integrations,'/api/ai':ai,'/api/readiness':readiness,'/api/diagnostics':diagnostics,'/api/account/password':changePassword,'/api/partner/admin':partnerPortal,'/api/partner/me':partnerPortal,'/api/partner/portal':partnerPortal,'/api/student/admin':studentPortal,'/api/student/me':studentPortal,'/api/student/portal':studentPortal,'/api/academy-one':academyOne,'/api/career-one':careerOne,'/api/student/requests':studentDocumentRequests,'/api/student/exams':studentExams,'/api/student/resources':studentPortal,'/api/compliance/roster':complianceRoster,'/api/billing':billing,'/api/billing/webhook':billingWebhook,'/api/student/billing':studentBilling,'/api/employee-onboarding':employeeOnboarding,'/api/employee-onboarding/portal':onboardingPortal,'/api/employee-onboarding/invitations':onboardingPortal,'/api/employee-onboarding/documents':onboardingDocuments};if(routes[url.pathname]){const fn=routes[url.pathname][req.method];if(!fn)return new Response('Method not allowed',{status:405});return fn(req);}if(url.pathname.startsWith('/api/'))return new Response('Not found',{status:404});
 const root=resolve('dist'),requested=resolve(root,'.'+decodeURIComponent(url.pathname));const safe=requested===root||requested.startsWith(root+'/');const path=safe&&existsSync(requested)&&statSync(requested).isFile()?requested:resolve(root,'index.html');if(!existsSync(path))return new Response('Build the frontend first',{status:503});const ext=path.split('.').at(-1),mime:any={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',ico:'image/x-icon'};return new Response(readFileSync(path),{headers:{'Content-Type':mime[ext!]||'application/octet-stream','Cache-Control':ext==='html'||url.pathname==='/sw.js'?'no-store':'public, max-age=3600','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'"}});
 });}
if(process.env.ACADEMY_TEST!=='true'){if(process.env.NODE_ENV==='production'&&(!/^https:\/\//.test(process.env.PUBLIC_ORIGIN||'')||!process.env.RECORDS_ENCRYPTION_KEY))throw Error('PUBLIC_ORIGIN and RECORDS_ENCRYPTION_KEY required for production.');createServer(async(incoming,out)=>{try{const chunks:Buffer[]=[];let size=0;for await(const chunk of incoming){size+=chunk.length;if(size>12_000_000){out.writeHead(413);out.end('Request too large');return;}chunks.push(chunk);}const host=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+ (process.env.PORT||3000);const headers=new Headers();for(const [k,v]of Object.entries(incoming.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);const request=new Request(new URL(incoming.url||'/',host),{method:incoming.method,headers,...(!['GET','HEAD'].includes(incoming.method||'GET')?{body:Buffer.concat(chunks)}:{})});const result=await handle(request,incoming.socket.remoteAddress||'unknown');out.writeHead(result.status,Object.fromEntries(result.headers));out.end(Buffer.from(await result.arrayBuffer()));}catch{out.writeHead(500,{'Content-Type':'application/json'});out.end(JSON.stringify({error:'Request unavailable'}));}}).listen(Number(process.env.PORT||3000),process.env.ACADEMY_HOST||'127.0.0.1',()=>console.log('KTWS Academy OS independent server listening'));}

