import ts from 'typescript';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {articles,frequency,paths,helpIntent} from '../lib/live-guide.ts';
import {roleModules} from '../lib/roles.ts';
import {schoolSections} from '../lib/simple-navigation.ts';
import {registry} from '../lib/one-registry.ts';
import {choices} from '../lib/management.ts';
import {INTEGRATION_CATALOG} from '../lib/integration-catalog.ts';
import {conditions,triggers} from '../lib/department-controls.ts';
const base='https://academy.ktworldsolutions.com/',read=p=>readFileSync(p,'utf8');
const save=(path,value)=>process.argv.includes('--check')?assert.equal(read(path)===value,true,'Refresh '+path):writeFileSync(path,value);
const lines=(p,rows)=>save(p,rows.join("\n").trimEnd()+'\n');
const pending='Implemented but awaiting authenticated acceptance',internal='Internal or developer-only',partial='Partially implemented',config='Configuration required',external='External dependency required';
const files=execFileSync('git',['ls-files','app','lib','shared','cloudflare','server','drizzle','main.tsx','scripts','tests']).toString().split('\n').filter(x=>/\.(tsx?|mjs|sql|jsonc)$/.test(x)&&x!=='scripts/master-directory.mjs').sort();
const tabSets=[],apiReferences=[],controls=[],api=[],services=[],flags=[],checks={},tables={},automations=[];
const clean=s=>s.replace(/\s+/g,' ').trim().slice(0,145);
for(const file of files){
 const code=read(file);
 if(file.startsWith('tests/')){checks[file]=code;continue}
 if(file.startsWith('scripts/'))continue;
 for(const m of code.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?["`]?([\w]+)/gi))(tables[m[1]]??=[]).push(file);
 if(!/\.tsx?$/.test(file))continue;
 for(const m of code.matchAll(/['"`](\/api\/[a-zA-Z0-9_\-\/]+)/g))apiReferences.push({file,path:m[1]});
 const tree=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true);
 function scan(n,owner){
  const line=tree.getLineAndCharacterOfPosition(n.getStart()).line+1;
  if(ts.isFunctionDeclaration(n)&&n.name||ts.isVariableDeclaration(n)&&n.initializer&&ts.isArrowFunction(n.initializer))owner=n.name.getText(tree);
  if(ts.isFunctionDeclaration(n)&&n.name&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){
   const item={file,line,name:owner};
   if(file.startsWith('app/api/')&&/^(GET|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(owner))api.push({...item,path:file.slice(3).replace('/route.ts','')});
   else services.push(item);
  }
  if(ts.isVariableDeclaration(n)&&/^(tabs|sections|views|panels)$/i.test(n.name.getText(tree))&&n.initializer)tabSets.push({file,line,owner,expression:n.initializer.getText(tree).slice(0,1300)});
  if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)){
   const tag=n.openingElement||n,type=tag.tagName.getText(tree);
   if(/^(button|summary|a|form|input|select|textarea|dialog|details|table|option|h[1-4]|nav)$|Button$|Tabs?$/.test(type)){
    const attrs=Object.fromEntries(tag.attributes.properties.filter(ts.isJsxAttribute).map(a=>[a.name.getText(tree),a.initializer?.getText(tree)||'true']));
    const text=n.children?.map(c=>ts.isJsxText(c)||ts.isJsxExpression(c)?c.getText(tree):'').join(' ');
    let parent=n.parent,submit='';
    while(parent){
     if(ts.isJsxElement(parent)&&parent.openingElement.tagName.getText(tree)==='form'){
      submit=parent.openingElement.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText(tree)==='onSubmit')?.initializer?.getText(tree)||'';
      break;
     }
     parent=parent.parent;
    }
    controls.push({file,line,column:n.getStart()-tree.getLineStarts()[line-1]+1,owner,type,label:clean(attrs['aria-label']||text?.trim()||attrs.placeholder||attrs.name||attrs.title||'')||'Inspect enclosing component',formSubmit:submit?clean(submit):undefined,handler:clean(attrs.onClick||attrs.onSubmit||attrs.onChange||attrs.href||attrs.to||''),disabled:attrs.disabled&&clean(attrs.disabled),status:/demo|preview|sandbox/i.test(file)?internal:partial});
   }
  }
  ts.forEachChild(n,c=>scan(c,owner));
 }
 scan(tree,'module');
 for(const m of code.matchAll(/\b(?:env|process\.env|import\.meta\.env)\.([A-Z_][A-Z0-9_]+)/g))flags.push([file,m[1]]);
}
const roles=['Owner',...Object.keys(roleModules)],byRole=Object.fromEntries(roles.map(r=>[r,articles(r)]));
const pages=articles('Owner').map(a=>{
 const auth=roles.filter(r=>byRole[r].some(p=>p.id===a.id));
 const href=base+(a.id.startsWith('dept.')?'?surface=enterprise&section='+a.id.slice(5):['command','teach','board','one'].includes(a.id)?'?surface='+a.id:'?view='+a.id);
 return {...a,href,roles:auth,taskType:frequency(a.id),prerequisite:a.steps[0],expected:a.steps[2],limitations:a.steps[3],related:articles('Owner').filter(b=>a.id!==b.id&&a.group===b.group).map(b=>b.id),status:a.id==='integrations'?config:['one','tpr','intelligence'].includes(a.id)?partial:a.id==='student-portal-preview'?internal:pending,tests:Object.keys(checks).filter(f=>checks[f].includes("'"+a.id+"'")),dependencies:['tpr','integrations','student-payments','student-communications','one'].includes(a.id)?'See connector catalog for external operations':'Signed-in role, campus and record access'};
});
for(const r of roles)for(const a of byRole[r])assert.ok(pages.some(p=>p.id===a.id));
const workflows=pages.flatMap(p=>p.actions.map(name=>({name,page:p.id,roles:p.roles.filter(r=>byRole[r].find(a=>a.id===p.id)?.actions.includes(name)),status:pending})));
const overrides=Object.entries(choices).flatMap(([scope,names])=>names.map(name=>({name,scope,roles:['Owner','Campus manager'],page:'command',status:pending})));
const connectors=INTEGRATION_CATALOG.map(({id,name,category,mode,summary,features,configuration,officialUrl})=>({id,name,category,mode,summary,features,configuration,officialUrl,status:mode==='Built in'?pending:mode==='Credentials required'?config:mode==='Planned integration'?partial:external}));
const reviews=JSON.parse(read('lib/scheduled-workflows.ts').match(/supported=new Set\((\[.*?\])\)/)[1].replaceAll("'",'"'));
for(const name of reviews)automations.push({name,type:'Opt-in daily review',source:'lib/scheduled-workflows.ts',status:config});
for(const name of triggers)automations.push({name,type:'Department task trigger',conditions,source:'lib/department-runner.ts',status:config});
const commands=registry.map(r=>({...r,status:pending}));
const studentTabs=Array.from(read('app/student-academy-one.tsx').match(/const tabs=(.*) as const/)[1].matchAll(/\['([^']+)'/g),m=>m[1]);
const students=studentTabs.map((name,i)=>({name,roles:['Student'],path:'My Training → '+name,steps:['Compare driving and observation. Select a dated entry and acknowledge or dispute the actual time.','Compare confirmed progress with the next goal. Ask the instructor about missing evidence.','Read the message, confirm the recipient and reopen your response.','Check the published dates and acknowledge only the schedule you reviewed.','Review employer information and record the actual application outcome.'][i],status:pending}));
const counts={navigationGroups:schoolSections.length,staffDestinations:pages.length,departmentWorkTypes:workflows.length,managementActions:overrides.length,commands:commands.length,studentQuickLinks:students.length,reviewSchedules:reviews.length,departmentTriggers:triggers.length,catalogEntries:connectors.length,jsxSites:controls.length,apiMethods:api.length,tableNames:Object.keys(tables).length};
counts.directoryEntries=pages.length+workflows.length+overrides.length+commands.length+students.length+automations.length+connectors.length;
const data={counts,pages,workflows,overrides,commands,students,automations,connectors,roleModules,controls,tabSets,apiReferences,api,tables,services,environmentReferences:flags,tests:Object.keys(checks)};
save('docs/capabilities.json',JSON.stringify(data,null,1)+'\n');
console.log(counts);
const page=id=>pages.find(x=>x.id===id);
const open=id=>'['+page(id).path+']('+page(id).href+')';
const procedure=p=>['','### '+p.title,'',open(p.id)+' · '+p.taskType+' · '+p.group,'',p.summary,'','Page access includes '+p.roles.join(', ')+'. '+p.status+'. '+p.dependencies+'.','',...p.steps.map((s,i)=>(i+1)+'. '+s),...(p.actions.length?['','Available work types include '+p.actions.join(', ')+'.']:[])];
const intro=['# Academy OS master capability inventory','','December 27, 2026 · Greensboro release review','','Use the Live User Guide inside Academy OS for access under your actual role. The links below require sign-in and retain server-side checks. Always confirm the campus and student before saving.','','## What the counts mean','','The directory has '+counts.directoryEntries+' indexed entries. They overlap by design. A procedure, an assistant action and an integration can refer to the same business operation. These counts measure source coverage. No end-to-end employee workflow is certified from a live authenticated session in this audit.','','| Source category | Count |','|---|---:|',...Object.entries(counts).map(([k,v])=>'| '+k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())+' | '+v+' |'),'',
'Navigation groups come from simple-navigation. A destination is a unique role-visible guide target. Work types are department and action pairs. A management action is a record type and decision pair. The four scheduled reviews and nine trigger types are supported definitions. They do not count enabled campus rules. The connector list includes manual and planned entries.','','## Evidence and limits','','The [machine inventory](docs/capabilities.json) gives source coordinates, JSX labels, handlers, routes, exported functions, schema names, environment variable names, rule options and access lists. JSX counts include headings, table and form elements, options and repeated components. A source location can render many times or never. Dynamic controls and conditional authorization require further runtime review. Source matches in tests are pointers, not proof of success.','','See tests/live-guide-browser.mjs for authenticated fictional role filtering, guide navigation and phone checks. See tests/student-save-browser.mjs for persistence and tests/task-first-browser.mjs for attendance. Deployment and database checks do not certify a workflow. Read permission never implies permission to approve, export, post hours or send messages.','','The first procedure step describes preparation. The third describes review and the last gives the follow-up or restriction. Treat control sites as partially assessed, even when their parent page opens. Developer and demo screens use separate evidence. See TITAN.md, ACADEMY_NEXUS_APEX_PROGRESS.md, ACADEMY_OS_3_PROGRESS.md and PROJECT_SIGNATURE_FUNCTIONAL_PARITY.md for historical scope only.'];
const detail=['','## Department workflow index','','Use the linked department procedure above. Choose the named work type only if offered for your role. Confirm the linked record, owner, due date and supporting evidence. Save, reopen the item and check the resulting state. A proposal still needs its designated reviewer.','',...workflows.map(w=>'- '+w.name+' · '+open(w.page)+' · '+w.roles.join(', ')+' · '+w.status),'','## Management exceptions','','Campus managers work within their campus. Owners must select the intended campus. Open '+open('command')+' and choose Management Override. Select the record and decision. Check the previous value. Enter the proposed correction, reason, management notes and evidence or permitted deferred follow-up. Confirm, reopen the record and review the audit trail. Keep missing evidence open. Never infer training, testing, licensing or settlement from an administrative decision.','',...overrides.map(o=>'- '+o.scope+' · '+o.name+' · '+o.status),'','## Academy One commands','','Open '+open('one')+' or press Alt+J. Describe one task and identify the record. Resolve ambiguous matches. Inspect the preview and any approval request. Reopen the destination to verify a claimed write. If unsupported, use the guide.','','The following actions await authenticated production acceptance.','',...commands.flatMap(c=>['### '+c.label,'',c.roles.join(', ')+'. Inputs include '+(c.inputs.join(', ')||'the current selection')+'. '+c.approval+'. '+c.recovery+'.','']),'## Automation','','Review rules in '+open('dept.automation')+'. Verify the active campus, eligible assignee and due date. Preview matches before activation. Look for a task and its audit event. Escalate incidents instead of repeating an uncertain run. Review tasks do not send messages or certify records.','','Daily review candidates include missing permit evidence, unconfirmed TPR receipts, overdue lead follow-up and out-of-service vehicles. Department conditions include '+conditions.join(', ')+'.','',...automations.map(a=>'- '+a.type+' · '+a.name+' · '+a.status),'','## Student self-service','','Sign in using the authorized individual account. Open Live User Guide · Students. Only the student’s own published records should be visible.','',''+students.map(s=>'- '+s.path+' · '+s.steps+' '+s.status+'.').join('\n'),'','## Connections','','Owners should inspect '+open('integrations')+'. Confirm provider approval, complete secure setup and check an authorized connection result before relying on any delivery. Never put credentials in a note.','',...connectors.flatMap(c=>['### '+c.name,'',c.summary+' · '+c.mode+' · '+c.status+'.',...c.configuration.map(s=>'- '+s),''])];
lines('ACADEMY_OS_MASTER_CAPABILITY_INVENTORY.md',[...intro,...pages.flatMap(procedure),...detail]);
const manager=[
 ['command','Start with the date, campus, absences and urgent approvals. Assign a named owner to each unresolved item.'],
 ['courses','Confirm the roster, date and training group. Enter actual status and elapsed time. Review exceptions before Save Attendance. Reopen the date.'],
 ['board','Check instructor coverage and vehicle conflicts before publishing a rotation. A booking cannot prove attendance.'],
 ['fleet','Compare ready equipment with outstanding defects and reservations. Remove unavailable vehicles from the plan.'],
 ['dept.enrollment','Expand Check training capacity. Set days, times, student demand and approved observers. Investigate zero instructor coverage before promising a seat.'],
 ['students','Find the student by number. Compare Current Stage with dated evidence. Save authorized changes and refresh.'],
 ['courses','Review Training Hours. Separate confirmed classroom, driving and observation. Investigate unclassified balances before adding entries.'],
 ['one','Use Digital Log to review a confirmed block. The assigned instructor starts, pauses, changes activity, finishes and posts verified time once.'],
 ['courses','Open the attendance record and Print daily log & history. For groups use Weekly attendance and Print cohort logs. Verify dates before downloading the PDF.'],
 ['command','Use Management Override for documented school graduation. Confirm the effective date and track deferred evidence separately from licensing.'],
 ['dept.enrollment','Find the existing applicant before creating an enrollment. Check program, funding, cohort and orientation.'],
 ['classes','Compare seats, assessed tuition, receipts, historical credits and balance. Investigate missing charges in the individual ledger.'],
 ['weekly-staff-reports','Confirm reporting dates and review staff submissions before preparing the campus report.'],
 ['closeout','Reconcile attendance against posted sessions. Assign unresolved discrepancies, check tomorrow’s coverage and sign out.']
];
const cadence=[
 ['Compare campus reports and review approvals, account access and recovery status.','Verify identity before issuing a private activation link. Suspend compromised access.'],
 ['Review staff reports, funding exceptions and the next week’s capacity.','Document overrides and assign deferred evidence. Escalate any disagreement with a signed record.'],
 ['Reconcile outstanding files, unanswered correspondence and overdue appointments.','Match incoming paperwork to the student number. Escalate conflicting identities.'],
 ['Review conversion, missing documents and upcoming cohort seats.','Resume an existing application. Obtain consent before communication.'],
 ['Compare the attendance history with lesson completion and unresolved assessments.','Correct a dated entry with a reason. Never create an assessment attempt from a historical average.'],
 ['Compare posted turns against vehicle use and investigate unequal driving opportunities.','Stop for a defect. Record interruptions and have a different manager review an unposted correction.'],
 ['Match sponsor authorizations and invoices to the ledger. Check historical settlements separately.','Check for a duplicate receipt before retrying. Use the authorized reversal workflow for mistakes.'],
 ['Compare your schedule, hours and documents with your own records.','Ask the office for access recovery. Report disputed time with the date and activity.']
];
const slugs=['owner','campus-manager','administrative-assistant','enrollment-specialist','classroom-instructor','yard-road-instructor','finance','student'];
const manuals=slugs.map((slug,i)=>{
 const path=paths[i],student=i===7;
 const rows=['# '+(student?'Student portal':path.name),'','## Start here','','Open [Academy OS]('+base+'). Use your own private activation link within 30 minutes and set a password. Sign in with your username. For recovery contact '+(student?'the school office.':'the owner. Check the campus and date. On a phone open Navigation at the upper left.'),'','## Daily','',student?'Check your published schedule and inbox. Review training progress, documents and balances. Use Live User Guide · Students.':path.brief,'',...(student?students.map(s=>'- '+s.path+' · '+s.steps):i===1?manager.map(([id,text],j)=>(j+1)+'. '+open(id)+' — '+text):path.ids.filter(id=>page(id)?.roles.some(r=>path.roles.includes(r))).map(id=>'- '+open(id)+' — '+page(id).steps[1])),'','## Weekly','',cadence[i][0],'','## As needed','',cadence[i][1],'','## Before leaving','','Reopen saved records and verify the date and result. If a save fails, preserve the draft and check the record before retrying. '+(student?'Ask the instructor about missing evidence.':'Assign follow-ups. Ask Academy One how to complete a procedure. Escalate missing permissions to the owner.')+' Sign out of shared devices.'];
 lines('docs/quick-start/'+slug+'.md',rows);return rows;
});
lines('ACADEMY_OS_OPERATIONAL_HANDOFF.md',['# Greensboro operational handoff','','[Open Academy OS]('+base+') · [Inventory](ACADEMY_OS_MASTER_CAPABILITY_INVENTORY.md) · [Printable manual](docs/Master-User-Manual.pdf) · [Machine inventory](docs/capabilities.json)','','## What are you trying to do?','','Open Live User Guide. Search for a task, filter by department or task type, then choose a procedure. Use Walk me through it or Open to reach the destination. Your sign-in limits the results. Ask Academy One “How do I print a daily log?” or “How do I check training capacity?”','','## Quick starts','',...manuals.map((r,i)=>'- ['+r[0].slice(2)+'](docs/quick-start/'+slugs[i]+'.md)'),'','## Handoff checks','','Confirm the enrolled roster and orientation schedule, authorized student access, employee activation, approved shifts and equipment readiness. Do not start a session against an unconfirmed record. Verify the live release with [health]('+base+'api/health) and the deployment run before relying on the manual.','','## Common points of confusion','','- Classroom attendance opens Take Attendance. Weekly review and group printing are secondary controls.','- Reported classroom hours do not post a session. Correct dated evidence in attendance.','- Historical settlement is separate from money received. Check the ledger before retrying a payment.','- Management graduation is separate from regulatory evidence. Deferred items remain visible.','- Capacity belongs to Admissions & Enrollment. A projection does not reserve a truck.','- Digital Log is inside Academy One. A guide response alone cannot verify an operation.','','## Maintenance','','After changes, compare the guide with the controls, regenerate with node scripts/master-directory.mjs --pdf using Playwright Chromium, then run npm test. Verify the new release from the guide revisions panel. Keep credentials and student data out of screenshots.','',...manuals[1]]);
import {createHash} from 'node:crypto';
import {PDFDocument} from 'pdf-lib';
const digest=value=>createHash('sha256').update(value).digest('hex');
const sample=readFileSync('docs/guide-sample.png');
const contentHash=digest(JSON.stringify([intro,manuals,pages,detail,digest(sample)]));
const pdfPath='docs/Master-User-Manual.pdf';
if(process.argv.includes('--pdf')){
 if(process.env.ACADEMY_MANUAL_RENDERER==='reportlab'){
  execFileSync('python',['scripts/manual-reportlab.py',pdfPath],{input:JSON.stringify({manuals,pages:pages.map(p=>({id:p.id,title:p.title,taskType:p.taskType,rows:procedure(p)})),detail,sample:'docs/guide-sample.png'}),stdio:['pipe','inherit','inherit']});
  writeFileSync('docs/manual.sha256',contentHash+' '+digest(readFileSync(pdfPath))+'\n');
 }else{
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({executablePath:process.env.ACADEMY_BROWSER_EXECUTABLE});
 try{
 const tab=await browser.newPage();
 await tab.route('**/*',r=>r.abort());
 const html=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g,'<a href="$2">$1</a>');
 const block=rows=>rows.filter(Boolean).map(s=>s.startsWith('#')?'<h2>'+html(s.replace(/^#+ /,''))+'</h2>':'<p>'+html(s.replace(/^- /,'• '))+'</p>').join('');
 const sheet=(name,body,id='')=>'<section id="'+id+'"><div class="bar">LONE STAR TRUCK DRIVING ACADEMY &nbsp; / &nbsp; '+name+'</div>'+body+'</section>';
 await tab.setContent('<!doctype html><html lang="en"><title>Academy OS • Master User Manual</title><style>@page{size:letter;margin:0.63in 0.7in 0.75in}body{font:10.6pt/1.4 Arial;color:#112943;margin:0}h1{font-size:37pt;line-height:1.1;margin:35pt 0 13pt}h2{font-size:15pt;margin:13pt 0 4pt;break-after:avoid}section{break-before:page}section:first-child{break-before:auto}.bar{border-bottom:2pt solid #0f7393;color:#00516c;font:bold 9pt Arial;letter-spacing:1pt;padding-bottom:8pt;margin-bottom:16pt}p{margin:5pt 0 8pt;orphans:3;widows:3}a{color:#005c83;text-decoration:underline}img{float:right;width:44%;margin:0 0 15pt 18pt}nav{columns:2}nav a{display:block;margin:3pt 0;font-size:9.2pt}.tight{font-size:9.5pt}article{break-inside:avoid}.tag{font-weight:bold;color:#00516c}</style><body>'+
 sheet('GREENSBORO  /  DECEMBER 2026','<h1>Academy OS<br>Master User Manual</h1><p class="tag">Staff and student field guide · December 27, 2026</p><img alt="Directory shortcuts in a fictional manager session" src="data:image/png;base64,'+sample.toString('base64')+'"><h2>Start with a task</h2><p>Sign in to Academy OS. Open Live User Guide and search by action. Filter by department or task type. Select a procedure and choose Walk me through it or Open.</p><p>Press Alt+J to ask Academy One for instructions. A reply does not confirm a saved record. Reopen the destination to verify the result.</p><p>These links require the corresponding role. Verify your campus. Some operations require approval or provider setup. The image uses a fictional test session.</p><h2>Quick starts</h2>'+manuals.map((r,i)=>'<a href="#role'+i+'">'+r[0].slice(2)+'</a><br>').join('')+'<p><a href="#index">Browse all staff procedures</a></p>')+
 manuals.map((r,i)=>sheet('QUICK START','<div class="tight">'+block(r)+'</div>','role'+i)).join('')+
 sheet('STAFF PROCEDURES','<h2>Find a destination</h2><nav>'+[...pages].sort((a,b)=>a.title.localeCompare(b.title)).map(p=>'<a href="#'+p.id+'">'+html(p.title)+'</a>').join('')+'</nav>','index')+
 pages.map(p=>sheet('PROCEDURE  /  '+html(p.taskType.toUpperCase()),'<div class="'+(p.steps.join('').length>1900?'tight':'')+'">'+block(procedure(p))+'</div>',p.id)).join('')+
 sheet('REFERENCE',block(detail))+'</body></html>');
 const bytes=await tab.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font:9px Arial;color:#234;margin:auto">ACADEMY OS &nbsp; • &nbsp; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',outline:true});
 writeFileSync(pdfPath,bytes);
 writeFileSync('docs/manual.sha256',contentHash+' '+digest(bytes)+'\n');
 }finally{await browser.close()}
 }
}
if(process.argv.includes('--check')||process.argv.includes('--pdf')){
 const bytes=readFileSync(pdfPath);
 assert.equal(read('docs/manual.sha256').trim(),contentHash+' '+digest(bytes),'Rebuild manual with --pdf');
 const doc=await PDFDocument.load(bytes);
 assert.ok(doc.getPageCount()>=pages.length);
 console.log('Manual pages',doc.getPageCount());
}
