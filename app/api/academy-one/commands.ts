import {graduationReadiness} from '../../../lib/enterprise';
import {historicalTheoryFor,historicalFacts} from '../../../lib/historical-theory';
import {theoryState} from '../../../lib/training';
import {watch} from './watch';
import {minutes} from '../../../lib/accountability';
import {campusReport} from './business';
import {planRecruitment} from '../../../lib/one-recruitment';
import {recommendations} from '../../../lib/one-insights';
import {conditions,triggers,rulePreview} from '../../../lib/department-controls';
import {canRead,canWrite} from '../../../lib/workspace-access';
import {registry,candidates,destinations,intent} from '../../../lib/one-registry';
import {prepareDraft} from '../../../lib/enrollment-draft';
import {requestTypes,matchesIdentity,enterpriseAdmissions,enterpriseManagers} from '../../../lib/academy-enterprise';
import {filingCategories,pendingFiling} from '../../../lib/office-mail';
import {validCalendarDay} from '../../../lib/group-plan';
import {campusZone} from '../../../lib/academy-one';
import {POST as saveRecords} from '../records/route';
import type {RecordData as R} from '../../../lib/training';
const reply=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const deny=(error:string,status=400)=>reply({error},status);
const link=(campus:string,path:string)=>'/?campus='+encodeURIComponent(campus)+'&'+path;
const uuid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export async function runCommand(req:Request,b:any,ctx:any,all:R[]){
 const {db,access,campus}=ctx,{role,scope,employeeId}=access,actor=access.user.userId,cid=campus.id;
 const now=new Date().toISOString(),day=new Date().toLocaleDateString('en-CA',{timeZone:campusZone(campus)});
 const allowed=registry.filter(d=>d.roles.includes(role)&&d.requires.every(k=>canRead(role,k)&&(d.mode!=='EXECUTE'||canWrite(role,k))));
 const local=all.filter(x=>x.campusId===cid&&canRead(role,x.kind));
 const staff=all.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(cid)&&enterpriseAdmissions.includes(x.accessRole));
 const options=destinations(role);
 const who=[scope,actor,cid,role];
 const where='owner=? AND actor=? AND campus=? AND role=?';
 const read=()=>db.prepare('SELECT * FROM academy_one_commands WHERE '+where+' AND id=?').bind(...who,b.id).first();
 const shape=(x:any)=>({id:x.id,prompt:x.prompt,action:x.action,state:x.state,updated:x.updated,revision:x.revision,inputs:JSON.parse(x.inputs),...JSON.parse(x.result)});
 if(b.operation==='history'){
  const list=await db.prepare('SELECT * FROM academy_one_commands WHERE '+where+' ORDER BY updated DESC LIMIT 40').bind(...who).all();
  return reply({history:list.results.filter((x:any)=>allowed.some(d=>d.id===x.action)).map(shape),allowed,options,alerts:recommendations(local,role,cid,employeeId,day),provider:'Deterministic templates'});
 }
 if(typeof b.id!=='string'||!uuid.test(b.id))return deny('Invalid request identifier.');
 let prior=await read();
 if(!prior){
  if(b.operation!=='plan'||typeof b.prompt!=='string'||b.prompt.length>180)return deny('Start a new command.');
  const parsed=intent(b.prompt);
  if(!parsed)return deny('Unsupported command. Use one of the available templates.');
  if(!allowed.some(d=>d.id===parsed.id))return deny('This command is outside your permissions.',403);
  await db.prepare("INSERT OR IGNORE INTO academy_one_commands(id,owner,actor,campus,role,action,prompt,state,inputs,result,created,updated) VALUES(?,?,?,?,?,?,?,'Draft','{}','{}',?,?)").bind(b.id,...who,parsed.id,b.prompt,now,now).run();
  prior=await read();
 }
 if(!prior)return deny('Command unavailable.',409);
 const action=allowed.find(d=>d.id===prior.action);
 if(!action)return deny('Permission changed.',403);
 if(['Saved','Cancelled','Answered','Guided'].includes(prior.state))return reply(shape(prior));
 if(!['plan','cancel','execute'].includes(b.operation))return deny('Unknown command operation.');
 if(b.operation!=='plan'&&b.revision!==prior.revision)return deny('Reload the latest command.',409);
 if(prior.state==='Running'&&Date.now()-Date.parse(prior.updated)<60000)return deny('Save in progress. Refresh history shortly.',409);
 const fields=['target','employee','deadline','category','trigger','condition','priority','start','end','room','steps','reason'] as const;
 const inputs:any=JSON.parse(prior.inputs);
 if(b.operation==='execute'&&prior.state!=='Ready')return deny('Review the current plan before saving.',409);
 if(b.operation==='plan'&&prior.state!=='Running')for(const key of fields)if(typeof b.inputs?.[key]==='string')inputs[key]=b.inputs[key].slice(0,120);
 async function store(state:string,summary:string,href=''){
  const previous=JSON.parse(prior.result);
  const timeline=[...(previous.timeline||[]),{state,at:new Date().toISOString(),revision:prior.revision+1}];
  const result=JSON.stringify({summary,href,timeline});
  const update=await db.prepare('UPDATE academy_one_commands SET state=?,inputs=?,result=?,updated=?,revision=revision+1 WHERE '+where+' AND id=? AND revision=?').bind(state,JSON.stringify(inputs),result,new Date().toISOString(),...who,b.id,prior.revision).run();
  if(!Number(update.meta?.changes??update.changes))return false;
  prior=await read();return true;
 }
 async function finish(state:string,summary:string,href='',extra={}){
  if(!await store(state,summary,href))return deny('Command changed. Reload history.',409);
  return reply({...shape(prior),...extra});
 }
 if(b.operation==='cancel')return prior.state==='Running'?deny('Check the in-progress save first.',409):finish('Cancelled','Cancelled before execution.');
 const parsed=intent(prior.prompt)!;
 const go=(p:string)=>link(cid,p);
 if(action.id==='academic'){
  if(!options.some(x=>x.id==='view:students'))return deny('Student access required.',403);
  if(!parsed.query)return finish('Guided','Open Student List, choose a student and select Graduation. Review the original documents before recording a certificate. For an earlier theory final, an instructor reviews the scored original in Grades and signs separately. A course average alone cannot replace a final.',''+go('view=students'));
  const query=parsed.query.trim().toLowerCase();
  const matches=local.filter(x=>x.kind==='students'&&(String(x.studentNumber||'')===query||x.name.toLowerCase().includes(query)));
  const match=matches.length===1?matches[0]:matches.find(x=>x.id===inputs.target);
  if(!match||matches.length>25)return finish('Draft',!matches.length||matches.length>25?'Search again using the student number or full name.':'Choose the intended student.', '',{choices:matches.length>25?[]:matches.map(x=>({id:x.id,label:x.name+' · '+(x.studentNumber||x.id.slice(-6))}))});
  const h=historicalTheoryFor(match,local),t=theoryState(match),gaps=graduationReadiness(match,local).gaps;
  const certificate=historicalFacts(match,local).some(x=>x.category==='School graduation certificate');
  const decision=local.find(x=>x.kind==='management-decisions'&&x.field==='School graduation'&&x.target===match.id);
  const summary=[match.name,decision?'Administrative status: '+decision.next+'.':'',certificate?'School certificate verified.':match.status==='Graduated'?'School graduation recorded.':'Check school certificate separately.',
   h?'Historical course average '+h.averagePercent+'%.':'',t.signed?'Theory sign-off recorded.':h&&!t.final?'Review the original scored final before requesting any retake.':t.label,
   gaps.length?gaps.length+' checklist items remain. '+gaps.slice(0,3).join(' · '):'Checklist ready for management review.',
   'Open Graduation for evidence. Owners and campus managers can use Management Override in the student record. This review makes no changes.'].filter(Boolean).join(' ');
  return finish('Guided',summary,go('view=students&academic=1&record='+encodeURIComponent(match.id)));
 }
 if(action.id==='flow')return finish('Guided','Preview triggers and review assignment before enabling a rule in Academy Flow.',go('surface=enterprise&section=automation'));
 if(action.id==='due'){
  const due=local.filter(x=>x.kind==='tasks'&&x.due&&x.due<=day&&!['Complete','Cancelled','Completed'].includes(x.status)&&(enterpriseManagers.includes(role)&&!/^my |^show my |^list my /i.test(prior.prompt)||employeeId&&x.assignedTo===employeeId));
  return finish('Answered',due.length+' open tasks due through '+day+' · '+(enterpriseManagers.includes(role)&&!/^my |^show my |^list my /i.test(prior.prompt)?'campus':'assigned to you'),go('view=tasks'));
 }
 if(action.id==='open'){
  const choices=options.filter(x=>x.label.toLowerCase().includes(parsed.query.toLowerCase())||x.id.split(':')[1]===parsed.query.toLowerCase());
  const choice=choices.find(x=>x.id===inputs.target)||(choices.length===1?choices[0]:null);
  if(!choice)return finish('Draft',choices.length?'Choose a workspace.':'No authorized match. Try the workspace name.', '',{choices});
  const [kind,key]=choice.id.split(':');
  return finish('Guided',choice.label,go((kind==='view'?'view=':'surface=enterprise&section=')+encodeURIComponent(key)));
 }
 if(['wheel','disputes','accountability'].includes(action.id)){
  const result=await watch(ctx,{op:'list'},all);
  if(!result.ok)return result;
  const {sessions,cases,day:today}=await result.json() as any;
  const href=go('surface=one&accountability=1');
  if(action.id==='wheel'){
   const monday=new Date(today+'T12:00Z');
   monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
   const from=monday.toISOString().slice(0,10);
   const matches=local.filter(x=>x.kind==='students'&&x.name?.toLowerCase()===parsed.query.toLowerCase());
   if(matches.length!==1)return finish('Guided','Unique full name required. Check the campus roster.',href);
   const entries=sessions.filter((r:any)=>r.student===matches[0].id&&r.day>=from&&r.day<=today&&r.state==='Verified');
   return finish('Answered',entries.length?minutes(entries.reduce((n:number,x:any)=>n+x.time.driving,0))+' verified driving minutes since '+from+' in your visible sessions. No credit inferred.':'No verified sessions visible this week. Actual driving time is unknown.',href);
  }
  const ids:string[]=action.id==='disputes'?cases.filter((x:any)=>['Correction','Disputed duration','Record inaccuracies'].includes(x.category)&&x.state!=='Resolved').map((x:any)=>x.student):sessions.filter((x:any)=>x.state==='Completed').map((x:any)=>x.student);
  const names=[...new Set(ids)].map(id=>local.find(x=>x.kind==='students'&&x.id===id)?.name||'See case');
  return finish('Answered',ids.length+(action.id==='disputes'?' open record concerns':' completed sessions awaiting verification')+'. '+names.join(', '),href);
 }
 if(action.id==='performance')return finish('Answered',await campusReport(ctx,local,day),go('surface=enterprise&section=finance'));
 if(action.id==='exceptions'){
  const alerts=recommendations(local,role,cid,employeeId,day);
  return finish('Answered',alerts.length?alerts.map(a=>a.label+' · '+a.count).join(' / '):'No matching exceptions in the authorized checks.','',{alerts});
 }
 if(action.id==='draft-rule'){
  const id='one-'+b.id;
  const href=go('surface=enterprise&section=automation');
  const reviewers=staff.filter(x=>['Campus manager','Regional admin'].includes(x.accessRole));
  const extra={staff:reviewers.map(x=>({id:x.id,label:x.name})),triggers,conditions,day};
  if(local.some(x=>x.id===id))return finish('Saved','Recovered the existing rule.',href);
  const {employee,deadline,trigger,condition,priority}=inputs;
  const rule={kind:'enterprise-work',section:'automation',workType:'Workflow rule',id,campusId:cid,status:'Open',name:trigger+' · '+condition,trigger,condition,due:deadline,assignedTo:employee,priority,details:'Generate an internal review task only. Management activation required.'};
  if(!validCalendarDay(deadline)||deadline<day||!reviewers.some(x=>x.id===employee)||!triggers.includes(trigger)||!conditions.includes(condition)||!['Normal','High'].includes(priority))return finish('Draft','Select a trigger, condition, reviewer, priority and start date.','',extra);
  const duplicate=local.some(x=>x.kind==='enterprise-work'&&x.workType==='Workflow rule'&&x.status!=='Cancelled'&&x.trigger===trigger&&x.condition===condition&&x.assignedTo===employee);
  if(duplicate)return finish('Guided','Review the existing rule for this trigger and reviewer.',href);
  const preview=rulePreview(rule,all,cid,deadline);
  if(!preview||preview.issue)return finish('Failed',preview?.issue||'Preview unavailable.','',extra);
  if(b.operation!=='execute')return finish('Ready',preview.matches.length+' current records would match on '+deadline+'. This saves a disabled draft only.','',extra);
  return persist([rule],'Rule saved as a draft. Edit and activate in Academy Flow after review.',href,extra);
 }
 const matches=candidates(local,cid,action.id,parsed.query);
 const choices=matches.map(r=>({id:r.id,label:r.name+' · '+r.kind+' · '+r.status+' · '+r.id.slice(-6)}));
 const person=matches.find(x=>x.id===inputs.target);
 const extra={choices,staff:staff.filter(x=>action.id==='approval'?enterpriseManagers.includes(x.accessRole)&&x.id!==employeeId:action.id!=='request'||enterpriseManagers.includes(role)||x.id===employeeId).map(x=>({id:x.id,label:x.name})),categories:action.id==="approval"?requestTypes.filter(t=>["Schedule change","Attendance correction","Refund","Additional training"].includes(t)):filingCategories,day};
 if(!person)return finish('Draft',choices.length?'Confirm the intended record at '+campus.name+'.':'No matching campus record. Check spelling or start the authorized intake workflow.','',extra);
 const token='one-'+b.id;
 let rows:R[]=[],href='',summary='';
 if(action.id==='visit'||action.id==='sequence'){
  const visit=action.id==='visit';
  const href=go(visit?'view=calendar&day='+encodeURIComponent(inputs.deadline||day):'surface=enterprise&section=enrollment&lead='+encodeURIComponent(person.id));
  if(local.some(x=>x.id===token))return finish('Saved','Recovered existing scheduled work.',href);
  const owner=staff.find(x=>x.id===inputs.employee);
  if(!owner)return finish('Draft','Choose a responsible employee.', '',extra);
  const plan=planRecruitment(action.id,person,owner,inputs,local,day,token);
  if('error' in plan)return finish('Draft',plan.error,'',extra);
  if(b.operation!=='execute')return finish('Ready',plan.preview+' · Review the plan. No messages will be sent.','',extra);
  return persist(plan.items,visit?'Visit saved to the calendar. No invitation sent.':plan.items.length+' internal reviews saved together. No messages sent.',href,extra);
 }
 if(action.id==='enroll'){
  const lead=person.kind==='leads'?person:local.find(x=>x.kind==='leads'&&x.id===person.sourceLead);
  const student=person.kind==='students'?person:local.find(x=>x.kind==='students'&&x.id===person.studentId);
  const current=local.find(x=>x.kind==='enrollments'&&x.status!=='Cancelled'&&(student&&x.studentId===student.id||lead&&x.leadId===lead.id));
  href=go('surface=enterprise&section=enrollment&application='+encodeURIComponent(current?.id||token));
  if(current)return finish(current.id===token?'Saved':'Guided','Existing application · '+current.status+'. Continue without creating a duplicate.',current.workflowVersion==='360'?href:go('view=students&record='+encodeURIComponent(current.studentId)));
  if(lead&&['Closed','Enrolled'].includes(lead.status)||student&&(student.status!=='Enrollment pending'||student.classId||student.enrollmentId||student.sessions?.length||student.sourceLead&&student.sourceLead!==lead?.id)||local.some(x=>x.kind==='students'&&x.id!==student?.id&&matchesIdentity(x,person))){
   return finish('Guided','Existing profile or enrollment conflict. Review the identity in Enrollment 360.',go('surface=enterprise&section=enrollment'+(lead?'&lead='+encodeURIComponent(lead.id):'')));
  }
  rows=prepareDraft(cid,{name:person.name,email:person.email||'',phone:person.phone||''},lead,student,token,'student-'+b.id);
  summary='Application draft saved. Complete contact details, program, funding and evidence in Enrollment 360. No seat or credit assigned.';
 }else{
  href=go(action.id==='approval'?'surface=enterprise&section=registrar':action.id==='follow'?'view=tasks&record='+token:'surface=enterprise&section=office');
  if(local.some(x=>x.id===token))return finish('Saved','Recovered the existing saved record.',href);
  const employee=extra.staff.find(x=>x.id===inputs.employee);
  if(!employee||!validCalendarDay(inputs.deadline)||inputs.deadline<day)return finish('Draft','Select an authorized employee and a current or future deadline.','',extra);
  if(action.id==='approval'){
   const reason=inputs.reason?.trim();
   if(!extra.categories.includes(inputs.category)||!reason)return finish('Draft','Select a student request and enter the reason.','',extra);
   if(local.some(x=>x.kind==='enterprise-work'&&x.workType==='Approval request'&&x.linkedId===person.id&&x.category===inputs.category&&!['Cancelled','Complete'].includes(x.status)))return finish('Guided','A matching request is already under review.',href);
   rows=[{id:token,kind:'enterprise-work',workType:'Approval request',section:'registrar',category:inputs.category,linkedId:person.id,campusId:cid,due:inputs.deadline,assignedTo:employee.id,status:'In review',name:inputs.category+' review',details:reason}];
   summary='Routed to management for review. No decision or change to the student record was made.';
  }else if(action.id==='follow'){
   if(['Closed','Enrolled'].includes(person.status))return finish('Failed','This inquiry is no longer active.');
   const existing=local.find(x=>x.kind==='tasks'&&(x.leadId===person.id||x.personId===person.id)&&!['Cancelled','Complete','Completed'].includes(x.status));
   if(existing)return finish('Guided','An open task already exists.',go('view=tasks&record='+encodeURIComponent(existing.id)));
   rows=[{id:token,kind:'tasks',campusId:cid,personId:person.id,assignedTo:employee.id,owner:employee.label,due:inputs.deadline,name:'Admissions follow-up — '+person.name,status:'Open',priority:'Normal',signalKey:person.id+':sales',operationsCase:true,category:'General follow-up',plan:'Review the inquiry and determine the next authorized contact.'}];
   summary='Follow-up saved in Tasks. No message was sent.';
  }else{
   if(!filingCategories.includes(inputs.category))return finish('Draft','Select the required document.','',extra);
   if(pendingFiling(local,cid,person.id,'Document request',inputs.category))return finish('Guided','A matching document request is already open. Check Front Office or ask your manager. No new request was created.',href);
   rows=[{id:token,kind:'enterprise-work',workType:'Correspondence',section:'office',category:'Document request',linkedId:person.id,campusId:cid,due:inputs.deadline,assignedTo:employee.id,status:'Open',name:'Request '+inputs.category,details:'Collect and verify the original in the student file.',requestedFile:inputs.category}];
   summary='Internal request saved in Front Office. No document has been verified or sent.';
  }
 }
 if(b.operation!=='execute')return finish('Ready','Review '+action.label+' for '+person.name+' at '+campus.name+'.','',extra);
 return persist(rows,summary,href,extra);
 async function persist(rows:R[],summary:string,href:string,extra:any){
 if(!await store('Running','Saving through the records service.'))return deny('Already processing this request.',409);
  const result=await saveRecords(new Request(new URL('/api/records',req.url),{method:'POST',headers:{Origin:new URL(req.url).origin,'Content-Type':'application/json'},body:JSON.stringify({records:rows})}));
  if(!result.ok)return finish('Failed',(await result.json() as any).error||'Save rejected. Check the record and retry.','',extra);
  return finish('Saved',summary,href);
 }
}
