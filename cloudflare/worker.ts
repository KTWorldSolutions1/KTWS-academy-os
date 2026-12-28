import {resource} from '../server/resources';
import {loginName,aliasStatement,manageStaffLogin} from '../lib/login-name';
import * as flowIncidents from '../app/api/flow-incidents/route';
import {runDepartmentRules} from '../lib/department-runner';
import * as staffLearning from '../app/api/staff-learning/route';
import {runOutreachDiscovery} from '../lib/outreach';
import * as intelligenceActions from '../app/api/intelligence-actions/route';
import {runCampusIntelligence} from '../lib/campus-intelligence';
import * as campusIntelligence from '../app/api/campus-intelligence/route';
import * as notifications from '../app/api/notifications/route';
import {emailAccountInvite} from '../lib/account-invite-email';
import {bindings,database,env} from './runtime';
import {identity} from '../server/context';
import {activate,authenticate,activation,allowedOrigin,sessionUser,sessionCookie,digest} from './auth';
import {getWorkspaceAccess,uniqueActiveEmployee} from '../lib/workspace-access';
import * as records from '../app/api/records/route';
import * as timeclock from '../app/api/timeclock/route';
import * as payrollReport from '../app/api/payroll-report/route';
import * as files from '../app/api/files/route';
import * as communications from '../app/api/communications/route';
import * as teamChat from '../app/api/team-chat/route';
import * as communicationBatch from '../app/api/communications/batch/route';
import * as outreach from '../app/api/outreach/route';
import * as calendarExport from '../app/api/calendar/export/route';
import * as integrations from '../app/api/integrations/route';
import * as tprConnection from '../app/api/tpr/connection/route';
import * as tprSubmit from '../app/api/tpr/submit/route';
import * as corrections from '../app/api/punch-corrections/route';
import * as scheduledWorkflows from '../app/api/scheduled-workflows/route';
import * as academySearch from '../app/api/academy-search/route';
import {runScheduledReviews} from '../lib/scheduled-workflows';
import * as intelligence from '../app/api/intelligence/route';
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
const worker={async fetch(req:Request,e:any){return bindings.run(e,async()=>{try{const u=new URL(req.url),ip=req.headers.get('CF-Connecting-IP')||'unknown';if(/^\/leadership-preview\/?$/.test(u.pathname)&&(req.method==='GET'||req.method==='HEAD')){
 const asset=await e.ASSETS.fetch(req);
 const headers=new Headers(asset.headers);
 headers.set('X-Robots-Tag','noindex, nofollow');
 headers.set('Referrer-Policy','no-referrer');
 headers.set('X-Content-Type-Options','nosniff');
 headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self' blob:; connect-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
 return new Response(asset.body,{status:asset.status,headers});
}if(u.pathname==='/api/health'&&req.method==='GET')return Response.json({ok:true,service:'academy-os',release:__ACADEMY_RELEASE_SHA__},{headers:{'Cache-Control':'no-store'}});if(u.pathname==='/api/auth/me'&&req.method==='GET'&&!req.headers.get('cookie')?.match(/(?:^|;\s*)academy_session=/))return Response.json({error:'Sign in required'},{status:401,headers:{'Cache-Control':'no-store'}});const db=database();if(req.method==='POST'&&u.pathname!=='/api/billing/webhook'&&!allowedOrigin(req))return Response.json({error:'Invalid origin'},{status:403});if(Number(req.headers.get('Content-Length')||0)>12_000_000)return new Response('Too large',{status:413});
if(u.pathname==='/api/auth/login'&&req.method==='POST')return authenticate(req,ip);
if(u.pathname==='/api/auth/activate'&&req.method==='POST')return activate(req,ip);
if(u.pathname==='/api/auth/logout'&&req.method==='POST'){const raw=req.headers.get('cookie')?.match(/(?:^|;\s*)academy_session=([^;]+)/)?.[1];if(raw)await db.prepare('DELETE FROM sessions WHERE token=?').bind(digest(raw)).run();return Response.json({ok:true},{headers:{'Set-Cookie':sessionCookie('',0)}});}
return identity.run(await sessionUser(req)||undefined as any,async()=>{const access=await getWorkspaceAccess();if(u.pathname.startsWith('/api/resources/'))return resource(req,access?.role||((await studentPortal.self())?'Student':identity.getStore()?'denied':undefined));if(u.pathname==='/api/auth/me')return access?Response.json({email:access.user.email,role:access.role}):Response.json({error:'Sign in required'},{status:401});
if(u.pathname==='/api/accounts/manage')return manageStaffLogin(req,access,db);
 if(u.pathname==='/api/accounts/invite'&&req.method==='POST'){if(access?.role!=='Owner')return Response.json({error:'Owner access required'},{status:403});const b:any=await req.json(),row=await db.prepare("SELECT payload FROM records WHERE id=? AND owner='academy-owner' AND kind='staff'").bind(b.staffId).first(),s=row?JSON.parse(row.payload):null;const staff=s;
 if(!staff||staff.id!==b.staffId||staff.status!=='Active'||!staff.accessRole||(!staff.campusIds?.length&&staff.accessRole!=='School owner'))return Response.json({error:'Check the active employee, role and campuses.'},{status:400});
 const contact=String(staff.email||'').trim().toLowerCase();
 if(contact&&!/^\S+@\S+\.\S+$/.test(contact))return Response.json({error:'Correct or remove the invalid email.'},{status:400});
 const key='staff:'+staff.id;
 const store=db;
 const existing=await store.prepare("SELECT id,email,password,active FROM accounts WHERE email=? OR (length(?)>0 AND lower(email)=?) OR id IN (SELECT json_extract(payload,'$.account') FROM audit WHERE record_id=? AND action='Employee login created' AND owner='academy-owner') LIMIT 2").bind(key,contact,contact,staff.id).all();
 let account=existing.results[0];
 const email=account?.email||contact||key;
 if(existing.results.length>1||!([key,contact].includes(email))||(await uniqueActiveEmployee(email))?.id!==staff.id)return Response.json({error:'Resolve conflicting staff identities before invitation.'},{status:409});
 if(email===key&&(b.delivery==='Email'||staff.accessRole==='School owner'))return Response.json({error:'Use private activation for non-owner username accounts.'},{status:400});
 if(account&&(!account.active||/^(external|student)-/.test(account.id)))return Response.json({error:'Resolve account eligibility before staff activation.'},{status:409});
 if(account?.id==='academy-owner')return Response.json({error:'Cannot reset owner here.'},{status:400});if(b.delivery==='Email'){if(b.confirmSend!==true)return Response.json({error:'Confirm invitation delivery.'},{status:400});if(!env.RESEND_API_KEY||!env.SCHOOL_EMAIL_FROM)return Response.json({error:'School email service is not configured. No invitation was issued.'},{status:503});if(account?.password)return Response.json({error:'This account is already activated. Use the existing sign-in or authorized password reset workflow.'},{status:409});}
 if(account&&b.createOnly===true)return Response.json({error:'An account already exists.'},{status:409});
 const accountId=account?.id||crypto.randomUUID();
 const username=await loginName(db,s.name,accountId);
 const alias=aliasStatement(db,username,accountId);
 if(!account){
  await db.batch([db.prepare('INSERT INTO accounts(id,email) VALUES(?,?)').bind(accountId,email),alias,
   db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES(?,'academy-owner',?,?,?,?,?)")
    .bind(crypto.randomUUID(),b.staffId,'Employee login created',new Date().toISOString(),JSON.stringify({account:accountId,username}),access.user.email)]);
  account={id:accountId};
 }else await alias.run();
 const link=new URL('/activate',env.PUBLIC_ORIGIN).href+'#token='+await activation(account.id);if(b.delivery==='Email')return emailAccountInvite(env,email,link);return Response.json({link,username,expiresMinutes:30},{headers:{'Cache-Control':'no-store'}});}
const routes:any={'/api/intelligence-actions':intelligenceActions,'/api/campus-intelligence':campusIntelligence,'/api/notifications':notifications,'/api/demo-feedback':demoFeedback,'/api/student/photo':studentPhoto,'/api/tpr/submit':tprSubmit,'/api/academy-search':academySearch,'/api/punch-corrections':corrections,'/api/scheduled-workflows':scheduledWorkflows,'/api/tpr/connection':tprConnection,'/api/payroll-report':payrollReport,'/api/timeclock':timeclock,'/api/records':records,'/api/files':files,'/api/team-chat':teamChat,'/api/communications':communications,'/api/communications/batch':communicationBatch,'/api/outreach':outreach,'/api/calendar/export':calendarExport,'/api/flow-incidents':flowIncidents,'/api/staff-learning':staffLearning,'/api/integrations':integrations,'/api/intelligence':intelligence,'/api/ai':ai,'/api/readiness':readiness,'/api/diagnostics':diagnostics,'/api/account/password':changePassword,'/api/partner/admin':partnerPortal,'/api/partner/me':partnerPortal,'/api/partner/portal':partnerPortal,'/api/student/admin':studentPortal,'/api/student/me':studentPortal,'/api/student/portal':studentPortal,'/api/academy-one':academyOne,'/api/career-one':careerOne,'/api/student/requests':studentDocumentRequests,'/api/student/exams':studentExams,'/api/student/resources':studentPortal,'/api/compliance/roster':complianceRoster,'/api/billing':billing,'/api/billing/webhook':billingWebhook,'/api/student/billing':studentBilling,'/api/employee-onboarding':employeeOnboarding,'/api/employee-onboarding/portal':onboardingPortal,'/api/employee-onboarding/invitations':onboardingPortal,'/api/employee-onboarding/documents':onboardingDocuments};if(routes[u.pathname])return routes[u.pathname][req.method]?routes[u.pathname][req.method](req):new Response('Method not allowed',{status:405});if(u.pathname.startsWith('/api/'))return new Response('Not found',{status:404});const result=await env.ASSETS.fetch(req),headers=new Headers(result.headers);if(u.pathname==='/sw.js'){headers.set('Cache-Control','no-cache');headers.set('Service-Worker-Allowed','/');}headers.set('Referrer-Policy','no-referrer');headers.set('X-Content-Type-Options','nosniff');headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'");return new Response(result.body,{status:result.status,headers});});}catch{return Response.json({error:'Request unavailable.'},{status:503});}});}};

export default {
 ...worker,
 async scheduled(_event:any,e:any,ctx:any){
  ctx.waitUntil(bindings.run(e,async()=>{
   try{const intelligence=await runCampusIntelligence(database());
   console.log('Campus intelligence scheduler',JSON.stringify(intelligence));}catch{console.error('Campus intelligence scheduler failed; retry on next scheduled run.');}
   try{await runOutreachDiscovery(database());}catch{console.error('Outreach discovery failed; retry on next scheduled run.');}
   const day=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
   try{await runDepartmentRules(database(),day)}catch{console.error('Department rules failed. Retrying next scheduled run.')}
   const result=await runScheduledReviews(database(),day);
   console.log('Scheduled campus workflow review completed',result.created);
  }));
 }
};

