import {buildCampusBriefing} from '../lib/campus-intelligence.ts';
// Optional local browser validation. Requires Playwright and a Chromium executable.
// Uses only a temporary local server and synthetic school records; never production sessions.
import {availableSchoolSections} from '../lib/simple-navigation.ts';
import {enterpriseSections} from '../lib/academy-enterprise.ts';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const dir=mkdtempSync(join(tmpdir(),'academy-browser-')),origin='http://127.0.0.1:4177';
const env={...process.env,ACADEMY_DATA_DIR:dir,PUBLIC_ORIGIN:origin,PORT:'4177',RECORDS_ENCRYPTION_KEY:'ef'.repeat(32),NODE_ENV:'test',ACADEMY_TEST:'false',STUDENT_PORTAL_ENABLED:'true',SCHOOL_FILE_UPLOADS_ENABLED:'true'};
for(const name of ['RESEND_API_KEY','SCHOOL_EMAIL_FROM','TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM_NUMBER','TPR_PRIVATE_KEY','TPR_CREDENTIAL_ID'])delete env[name];
const simulateMonday=process.env.ACADEMY_MONDAY==='1';
const preload=simulateMonday?['--import','./tests/monday-clock.mjs']:[];
const setClock=async page=>{if(simulateMonday)await page.clock.setFixedTime(new Date('2026-12-28T20:30:00Z'));};
const setup=spawnSync(process.execPath,[...preload,'dist-server/setup-owner.js','owner@test.example'],{env,encoding:'utf8'});assert.equal(setup.status,0);
const token=setup.stdout.split('#token=')[1].trim();
const server=spawn(process.execPath,[...preload,'dist-server/index.js'],{env,stdio:'ignore'});let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const out=process.env.SIGNATURE_REVIEW;
 assert.ok(out,'Set SIGNATURE_REVIEW to an existing private screenshot directory');
 const date='2026-12-28',campusId='north',base={campusId,status:'Active'};
 const staff=(id,name,accessRole='Instructor')=>({...base,kind:'staff',id,name,email:id+'@example.test',accessRole,campusIds:[campusId]});
 const people=[staff('jm','Jordan Mercer','Campus manager'),staff('ar','Alex Rivera'),staff('dp','Devon Park'),staff('em','Ellis Manning')];
 const extra=['Regional admin','Admin assistant','Enrollment specialist','Front desk'];
 people.push(...extra.map((role,i)=>staff('extra'+i,'Sample '+role,role)));
 const students=['Morgan Hayes','Avery Brooks','Micah Reed','Riley Shaw','Taylor Ford','Noah Bell','Maya Price','Sam Carter','Logan West','Cameron Lane','June Franklin','Blake Cole'].map((name,i)=>({...base,id:'s'+i,name,email:'fictional-learner-'+i+'@example.test',kind:'students',status:i<6?'Yard':i<9?'Road':'Classroom',program:'Class A',cohort:'Winter session',startDate:'2026-12-01',targetYard:50,targetTheory:50,targetRoad:60,
 sessions:Array.from({length:6},(_,n)=>({id:'segment-'+i+'-'+n,phase:n<4?'Classroom':'Yard',date:'2026-12-'+(14+n),hours:8,instructor:'Alex Rivera',mode:n===5?'Observation':'Instruction',attendance:'Present'}))}));
 const trucks=['Silverline 01','Day Cab 02','Sleeper 03'].map((name,i)=>({...base,id:'t'+i,name,kind:'fleet',status:i===2?'Maintenance':'Ready'}));
 const runs=[['07','09',0,'ar',0,'Yard'],['07','09',9,'em',null,'Classroom'],['09','11',6,'dp',1,'Road'],['09','11',2,'ar',0,'Yard'],['12','14',7,'ar',1,'Road'],['14','16',4,'ar',0,'Yard'],['14','16',8,'dp',1,'Road']].map(([a,b,n,employeeId,unit,phase],i)=>({...base,id:'r'+i,kind:'training-assignments',name:'Training lesson',phase,employeeId,studentId:'s'+n,unitId:unit==null?'':'t'+unit,date,start:a+':00',end:b+':00',status:i===6?'Planned':'Confirmed',lessonObjective:phase==='Road'?'Lane control and turns':'Straight-line backing'}));
 const db=new DatabaseSync(join(dir,'academy.sqlite'));
 const sampleBrief=buildCampusBriefing({id:campusId,name:'Greensboro'},[{id:'supply',kind:'enterprise-work',campusId,section:'automation',workType:'Inventory item',minimum:1,history:[]}],[],date,'America/New_York');
 for(const row of [{kind:'partners',id:'org1',name:'Fictional referral agency',campusId,status:'Active'},
 {kind:'leads',id:'prospect1',campusId,partnerId:'org1',status:'New inquiry',name:'Fictional applicant',followUp:date,notes:[]},sampleBrief,{kind:'campuses',name:'Greensboro',id:campusId,status:'Active'},{kind:'campuses',name:'Mansfield',id:'south',status:'Active'},{kind:'campuses',name:'Dallas',id:'west',status:'Active'},...people,...students,...students.map(s=>({id:'source-'+s.id,kind:'source-attendance-audits',name:'PoliSchool attendance snapshot',status:'Needs category reconciliation',campusId,studentId:s.id,source:'PoliSchool',asOf:'2026-12-25',sourceAttended:136,sourceOffered:144,sourceNotes:'PRIVATE synthetic review note',auditedAt:'2026-12-25T12:00:00Z'})),{...students[0],id:'excluded',campusId:'south',name:'Other campus'},...trucks,...runs,
 {...base,kind:'rotation-days',id:'rotation:north:'+date,date,status:'Published',fullDay:['s0'],revision:1,coverage:['ar','em','dp'],
  blocks:[{start:'14:00',end:'16:00',studentIds:['s10'],conditional:true}]},
 {...base,kind:'rotation-days',id:'rotation:north:2026-12-29',date:'2026-12-29',status:'Published',fullDay:[],revision:1,coverage:[],blocks:[{start:'09:00',end:'11:00',studentIds:['s11'],confirmationPending:true}]},
 {...base,kind:'yard-turns',id:'turn',name:'Backing turn',date,status:'In progress',studentId:'s0',employeeId:'ar',unitId:'t0',mode:'Driving',activity:'Straight-line backing',startedAt:'2026-12-28T13:16:43Z'},
 {...base,kind:'test-bookings',name:'Skills test · Micah Reed',id:'appt',date:'2026-12-30',status:'Scheduled',studentId:'s2'}]){
 db.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(row.id,row.kind,JSON.stringify(row),new Date().toISOString());
 }
 db.close();
 browser=await chromium.launch({executablePath:process.env.ACADEMY_BROWSER_EXECUTABLE,headless:true});
 const owner=await browser.newContext();
 const post=(ctx,path,data)=>ctx.request.post(origin+path,{headers:{Origin:origin},data});
 const ownerPassword=crypto.randomUUID();
 assert.equal((await post(owner,'/api/auth/activate',{token,password:ownerPassword})).status(),200);
 for(const width of [390,1366])for(const [target,label] of [['?resource=package.zip','a[href="/api/resources/package.zip"]'],['?guide=resources','#employee-resources[open]'],['?view=classes','.titlebar h1']]){
  if(width===1366&&target.includes("classes"))continue; // Keep within the five sign-in limit.
  const auth=await browser.newContext({viewport:{width,height:844}});
  const screen=await auth.newPage();
  await screen.goto(target.includes('package')?origin+'/api/resources/package.zip':origin+'/'+target);
  await screen.locator('input[name=email]').fill('owner@test.example');
  await screen.locator('input[name=password]').fill(ownerPassword);
  await screen.locator('form button').filter({hasText:'Sign in'}).first().click();
  for(let attempt=0;attempt<2;attempt++){
   if(attempt)await screen.reload();
   await screen.locator(label).first().waitFor({timeout:10000});
   assert.equal(new URL(screen.url()).search,target);
   if(target.includes('classes'))assert.equal(await screen.locator('.sg-crumb b').textContent(),'Classes & Dates');
   else if(target.includes('package')){
    const [download]=await Promise.all([screen.waitForEvent('download',{timeout:10000}),screen.locator(label).click()]);
    assert.equal(await download.failure(),null);
    assert.match(download.suggestedFilename(),/\.zip$/);
   }
   else assert.equal(await screen.locator('#employee-resources a[href$="owner.pdf"]').count(),1);
  }
  await auth.close();
 }
 console.log('PASS shared guide and Classes sign-in and reload');
 const outreachPath='/api/outreach?campusId='+campusId;
 const testEventDate=simulateMonday?'2027-01-15':new Date(Date.now()+14*86400000).toISOString().slice(0,10);
 const testEvent={name:'Fictional career outreach',date:testEventDate,endDate:testEventDate,start:'10:00',end:'12:00',location:'Fictional center, Greensboro, NC',sourceUrl:'https://example.test/event',description:'Synthetic test only'};
 const createOutreach=await post(owner,outreachPath,{action:'add',event:testEvent});assert.equal(createOutreach.status(),200,await createOutreach.text());
 const outreachData=await (await owner.request.get(origin+outreachPath)).json();const outreachId=outreachData.events.find(x=>x.name===testEvent.name)?.id;assert.ok(outreachId);
 async function openModules(ctx,role){
  await (await import('./live-guide-browser.mjs')).guideCheck(ctx,origin,role);
  if(process.env.ACADEMY_CLICK_SIDEBAR==="1")await (await import("./signature-sidebar.mjs")).checkSidebar(ctx,origin,role);
  if(process.env.ACADEMY_ALL_MODULES!=='1')return;
  const pages=availableSchoolSections(role).flatMap(s=>s.pages);
  const tab=await ctx.newPage();
  tab.setDefaultTimeout(5000);
  tab.on('pageerror',e=>errors.push(role+' '+e.message));
  for(const mode of ['classic','signature']){
   for(const {id,label} of pages){
    await tab.goto(origin+'/?'+mode+'=1&view='+encodeURIComponent(id));
    const title=tab.locator('.titlebar h1').first();
    await title.waitFor();
    assert.equal(await title.innerText().then(t=>t.trim().toLowerCase()),label.toLowerCase(),role+' '+mode+' '+id);
    assert.equal(await tab.locator('.sg-shell').count(),1);
    assert.equal(await tab.locator('.app-sidebar').count(),0,role+' legacy navigation must not mount');
   }
   console.log('Opened',pages.length,mode,'modules for',role);
  }
  await tab.close();
 }
 let managerState,managerPassword;
 const errors=[];
 for(const [id,role] of [['jm','command'],['ar','instruction']]){
 const ctx=await browser.newContext({colorScheme:'light',reducedMotion:'reduce',timezoneId:'America/New_York'});
 const page=await ctx.newPage();page.setDefaultTimeout(15000);
 page.on('response',r=>{if(r.status()>=500)console.warn('Server response',r.status(),new URL(r.url()).pathname)});
 page.on('pageerror',e=>console.warn('Browser error',e.message));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',r=>r.abort());
 if(process.env.AXE_SCRIPT)await page.addInitScript({path:process.env.AXE_SCRIPT});
 await page.clock.setFixedTime(new Date('2026-12-28T13:30:00Z'));
 async function snap(name,width=1440,height=960){
  await page.setViewportSize({width,height});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
  await page.waitForTimeout(170);
  const dx=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  if(dx>1)console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(el=>el.getBoundingClientRect().right>innerWidth+2&&el.clientWidth>0).slice(0,12).map(el=>[el.tagName,el.className,el.clientWidth])));
  if(dx>1)errors.push(name+' overflow '+dx);
  if(process.env.AXE_SCRIPT&&['command','command-dark','login','dossier','instruction-phone','outdoor','board-phone'].includes(name)){
   if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:process.env.AXE_SCRIPT});
   const result=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary?.slice(0,175)]));
   console.log(name,JSON.stringify(result));if(result.length)errors.push(name+' accessibility violations');
  }
  await page.screenshot({path:join(out,name+'.png')});
 }
 async function pair(name){await snap(name);await snap(name+'-phone',390,844);await page.setViewportSize({width:1440,height:960})}
 const invite=await (await post(owner,'/api/accounts/invite',{staffId:id})).json();
 if(id==='jm'){
  await page.goto(origin);await page.locator('.sg-entry').waitFor();await pair('login');
  for(const width of [320,375,390,414,430]){
   await page.setViewportSize({width,height:740});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width);
  }
  console.log('Logo colors',await page.locator('.sg-access img').evaluate(img=>{
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,colors={};
   for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255){const key=Array.from(pixels.slice(i,i+3)).map(v=>v.toString(16).padStart(2,'0')).join('');colors[key]=(colors[key]||0)+1;}
   return Object.entries(colors).sort((a,b)=>b[1]-a[1]).slice(0,2);
  }));
  await page.getByText('Forgot your password?').click();await page.getByText(/Contact your campus office or school administrator for a single-use/).waitFor();
  assert.ok(invite.username);
  await page.getByLabel('Email or username').fill(invite.username);
  await page.locator('input[name=password]').fill(invite.link.split('#token=')[1]);
  await page.getByRole('button',{name:/^Sign in/}).click();
  await page.locator('[name=confirm]').waitFor();
  assert.equal((await ctx.request.get(origin+'/api/records')).status(),401);
  await page.goto(origin);await page.goto(invite.link);
  await page.locator('[name=confirm]').waitFor();await pair('activation');
 }
 const password=crypto.randomUUID();
 if(id==='jm'){
  await page.locator('input[name=password]').fill(password);await page.locator('input[name=confirm]').fill(password);
  await page.getByRole('button',{name:/Activate account/}).click();
 }else{
  const activated=await post(ctx,'/api/auth/activate',{token:invite.link.split('#token=')[1],password});
  assert.equal(activated.status(),200);
  await ctx.clearCookies();await page.goto(origin);
  await page.locator('input[name=email]').fill('ar@example.test');await page.locator('input[name=password]').fill(password);
  await page.getByRole('button',{name:/^Sign in/}).click();
 }
 await page.locator('.sg-band').waitFor();await pair(role);
 await page.setViewportSize({width:820,height:1100});await snap(role+'-tablet',820,1100);
 await page.getByLabel('Navigation',{exact:true}).click();
 await page.getByRole('dialog',{name:'Navigation'}).waitFor();
 await page.keyboard.press('Escape');await page.setViewportSize({width:1440,height:960});
 if(id==='jm'){
  await page.locator('.sg-stop>button').first().click();
  await page.getByText('Open dossier').click();
  const attendance=page.getByRole('region',{name:'PoliSchool attendance reconciliation'});
  await attendance.getByText('PoliSchool credited attendance',{exact:true}).waitFor();
  assert.match(await attendance.innerText(),/136\s*\/\s*144 h/);
  assert.match(await attendance.innerText(),/88 h unreconciled difference/);await pair('dossier');
  const billingResponse=page.waitForResponse(r=>r.url().includes('/api/billing?studentId='));
  await page.locator('.sg-tabs').getByRole('button',{name:'Journey'}).click();
  await page.getByRole('heading',{name:'Student timeline'}).waitFor();
  assert.equal((await billingResponse).status(),200);
  await page.getByText('Loading payment history…').waitFor({state:'hidden'});
  assert.equal(await page.getByText(/Payment history unavailable/).count(),0);
  await page.keyboard.press('Escape');
  await page.locator('.sg-side').getByLabel('Training schedule').click();
  await page.locator('.sg-board').waitFor();await pair('board');
  await page.locator('.group-plan').getByText(/Conditional — outstanding/).waitFor();
  const board=page.locator('.sg-board');
  const groups=board.locator('.sg-published-group');
  assert.equal(await groups.count(),5,'Full-day roster in all four columns and the returning block');
  assert.equal(await groups.getByRole('button',{name:'Morgan Hayes',exact:true}).count(),4);
  await groups.getByRole('button',{name:'June Franklin',exact:true}).waitFor();
  assert.match(await groups.last().innerText(),/Incoming classroom: Devon Park/);
  assert.match(await board.innerText(),/Conditional — outstanding exam or remediation only/);
  assert.ok(!(await board.innerText()).includes('Open slot'));
  const href=await page.getByText('Calendar 14:00–16:00').getAttribute('href');
  assert.match(decodeURIComponent(href),/STATUS:TENTATIVE/);
  assert.ok(!decodeURIComponent(href).includes('Franklin'));
  await board.getByText('Suggest alternative times').click();
  await board.getByText('No alternative meets the planning checks.').waitFor();
  await board.getByText('Suggest alternative times').click();
  await page.locator('.sg-board select').first().selectOption('12:00');
  await page.getByText('Cancel',{exact:true}).click();
  await page.locator('.sg-board select').first().selectOption('07:00');
  await page.getByText('Save move',{exact:true}).click();
  await page.getByText(/Draft moved/).waitFor();
  const saved=(await (await ctx.request.get(origin+'/api/records')).json()).records.find(x=>x.id==='r6');
  assert.equal(saved.start,'07:00');assert.equal(saved.status,'Planned');
  await page.getByText('Plan & publish').click();
  await page.locator('.ops-dispatch').waitFor();
  assert.equal(await page.getByLabel('Training date',{exact:true}).inputValue(),date);
  await page.goBack();await page.locator('.sg-board').waitFor();
  await page.goBack();await page.locator('.sg-band').waitFor();
  await page.getByLabel('Profile and appearance').click();await page.getByLabel('Appearance',{exact:true}).selectOption('dark');await page.keyboard.press('Escape');await snap('command-dark');
  await page.getByLabel('Command search').click();await page.locator('.quick-find-sheet').waitFor();await snap('search');
  await page.keyboard.press('Escape');
  await page.locator('.sg-dock .academy-help-launch').click();
  await page.locator('.academy-help-dialog[open]').waitFor();await page.keyboard.press('Escape');
  await page.getByLabel('Collapse sidebar').click();await page.getByLabel('Expand sidebar').click();
  await page.locator('.sg-notify>button').click();await page.getByRole('dialog',{name:'Notifications'}).waitFor();
  await page.getByLabel('Close notifications').click();
 }else{
  await page.getByLabel('Profile and appearance').click();await page.getByLabel('Appearance',{exact:true}).selectOption('outdoor');await page.keyboard.press('Escape');await snap('outdoor',390,844);
  await page.getByRole('region',{name:'Daily workflows'}).getByRole('button',{name:/^Attendance/}).click();
  await page.locator('.sg-tool').waitFor();
  await snap('attendance-check',390,844);
  await page.goBack();await page.locator('.sg-band').waitFor();
  // Actual authenticated instructor calendar: the published slots remain distinct from attendance.
  await page.setViewportSize({width:1440,height:960});
  await page.locator('.sg-side').getByRole('button',{name:'School calendar',exact:true}).click();
  const daily=page.getByRole('region',{name:'Selected day schedule'});
  await page.getByRole('button',{name:/28.*14:00–16:00 Supplemental training/}).click();
  await daily.getByText('14:00–16:00 Supplemental training',{exact:true}).waitFor();
  assert.match(await daily.innerText(),/June Franklin/);
  assert.match(await daily.innerText(),/Conditional — outstanding exam or remediation only/);
  assert.match(await daily.innerText(),/Returning group Ellis Manning; regular group Alex Rivera/);
  assert.match(await daily.innerText(),/Morgan Hayes/);
  assert.ok(!(await daily.innerText()).includes('Other campus'));
  assert.equal(await page.getByRole('button',{name:'New announcement',exact:true}).count(),0);
  assert.equal(await page.getByRole('heading',{name:'Community outreach opportunities'}).count(),0);
  // Same date and same roster when traversing from calendar to board and back.
  await page.getByRole('button',{name:/29.*09:00–11:00 Supplemental training/}).click();
  await daily.getByText('09:00–11:00 Supplemental training',{exact:true}).waitFor();
  await daily.getByRole('link',{name:'Open rotation board for this day'}).click();
  await page.locator('.sg-board').waitFor();
  assert.equal(await page.getByLabel('Training date',{exact:true}).inputValue(),'2026-12-29');
  const published=page.locator('.sg-board .sg-published-group');
  await published.getByRole('button',{name:'Blake Cole',exact:true}).waitFor();
  assert.match(await published.innerText(),/Confirm attendance/);
  assert.match(await published.innerText(),/Instructor coverage needs review/);
  assert.equal(await page.locator('.sg-board select').count(),0,'Instructor cannot move individual drafts');
  await page.getByRole('button',{name:'View school calendar'}).click();
  await daily.getByText('09:00–11:00 Supplemental training',{exact:true}).waitFor();
  assert.match(await daily.innerText(),/Dec 29, 2026/);
  assert.match(await daily.innerText(),/Blake Cole/);
  await page.locator('.sg-side').getByRole('button',{name:'My instruction',exact:true}).click();await page.locator('.sg-band').waitFor();
 }
 const saved=async()=> (await (await ctx.request.get(origin+'/api/records')).json()).records.filter(r=>r.kind==='students');
 const before=await saved();
 assert.equal(before.length,students.length);
 assert.ok(!before.some(r=>r.id==='excluded'));
 await page.setViewportSize({width:1440,height:960});
 await page.getByRole('button',{name:'All tools',exact:true}).click();
 assert.equal((await ctx.request.get(origin+'/api/flow-incidents?campus=south')).status(),403);
 const oneRequest={action:'command',campusId,id:crypto.randomUUID(),operation:'plan',prompt:'Enroll Example'};
 assert.equal((await post(ctx,'/api/academy-one',{...oneRequest,campusId:'south'})).status(),403);
 if(id==='ar'){
  assert.equal((await ctx.request.get(origin+'/api/billing?purpose=cohort-tuition')).status(),403);
  assert.equal((await post(ctx,'/api/academy-one',oneRequest)).status(),403);
  assert.equal((await post(ctx,'/api/academy-one',{...oneRequest,prompt:'Open Academy Flow'})).status(),403);
  assert.equal((await post(ctx,'/api/academy-one',{...oneRequest,prompt:'Show campus performance'})).status(),403);
 }
 assert.equal((await ctx.request.get(origin+'/api/flow-incidents?campus='+campusId)).status(),id==='jm'?200:403);
 const expected=availableSchoolSections(id==='jm'?'Campus manager':'Instructor').flatMap(s=>s.pages.map(q=>q.label));
 const tools=page.getByRole('dialog',{name:'All tools'});
 assert.deepEqual(await tools.locator('details button:not([aria-pressed])').allTextContents(),expected);
 await tools.getByLabel('Search all tools').fill('training hours');
 await tools.getByRole('button',{name:'Training hours & reconciliation'}).waitFor();
 await tools.getByLabel('Search all tools').fill('');

 await tools.locator('summary').first().click();
 await tools.getByRole('button',{name:'Favorite '+expected[0],exact:true}).click();
 await page.keyboard.press('Escape');
 await page.setViewportSize({width:390,height:844});
 await page.getByLabel('Navigation',{exact:true}).click();
 await page.getByRole('button',{name:'Classroom attendance',exact:true}).click();
 const history=page.locator('.classroom-history');
 await history.locator(':scope > summary').click();
 assert.equal(await history.locator('details').count(),before.length);
 await history.getByText(/Morgan Hayes.*32 h/).click();
 await history.locator('details[open]').getByText(/2026-12-14 · Present/).first().waitFor();
 await page.getByLabel('Profile and appearance').click();
 assert.equal(await page.getByText('Classic Workspace',{exact:true}).count(),0);
 await page.keyboard.press('Escape');
 // Old stored preferences and explicit Classic links must resolve into Signature.
 await page.evaluate(email=>localStorage.setItem('academy-workspace:'+email,'classic'),id+'@example.test');
 await page.goto(origin+'/?classic=1&view=courses');
 await page.locator('.sg-shell').waitFor();
 await page.locator('.classroom-history').waitFor();
 assert.equal(await page.locator('.app-sidebar').count(),0);
 assert.equal(await page.getByText('Signature Workspace',{exact:true}).count(),0);
 await page.keyboard.press('Control+k');
 for(const label of expected){
  await page.locator('#quick-find-input').fill(label);
  await page.locator('.quick-find-results').getByText(label,{exact:true}).first().waitFor();
 }
 await page.locator('#quick-find-input').fill('Take Attendance');
 await page.locator('#quick-find-input').press('ArrowDown');await page.keyboard.press('Enter');
 await history.locator(':scope > summary').click();
 assert.equal(await history.locator('details').count(),before.length);
 await history.getByText(/Morgan Hayes.*32 h/).click();
 await history.locator('details[open]').getByText(/2026-12-14 · Present/).first().waitFor();
 await snap(role+'-legacy-link-attendance',390,844);
 await page.goto(origin);
 await page.locator('.sg-shell').waitFor();
 for(const mode of ['classic','signature']){
  await page.goto(origin+'/?'+mode+'=1&view=students&record=s0');
  await page.locator('.drawer').getByText('Recorded classroom instruction · 32 h',{exact:true}).waitFor();
  assert.equal(await page.getByText(/No prior classroom hours/).count(),0);
  await page.locator('.drawer summary').filter({hasText:'Individual training plan'}).click();
  await page.locator('.drawer').getByText(/32 of 50 h · 18 h remaining/).waitFor();
  const group=page.locator('.drawer').getByRole('region',{name:'Published group schedule'});
  await group.getByText('2026-12-28 · 07:00–11:00').waitFor();
  assert.equal(await group.locator('.reportrow').count(),2);
  await page.goto(origin+'/?'+mode+'=1&view=courses');
  await page.locator('.dailycard .entry-times>summary').first().click();
  await page.locator('.dailycard .entry-times[open]').getByText(/32 h classroom instruction recorded/).waitFor();
  assert.equal(await page.getByText(/No reported classroom hours saved/).count(),0);
 }
 if(id==='jm'){
  await page.getByLabel('Training workspace').selectOption('Daily logs');
  await page.locator('.trainingcontrols input[type=date]').fill(date);
  await page.getByLabel('Find student').fill('Morgan Hayes');
  const learner=page.locator('.daily-evidence-student').filter({hasText:'Morgan Hayes'});
  await learner.locator(':scope > summary').click();
  const Log=learner.locator('.duty-grid-section');
  await Log.getByText("DRIVER'S DAILY LOG",{exact:true}).waitFor();
  for(const name of ['1. Off Duty','2. Sleeper Berth','3. Driving','4. On Duty (Not Driving)'])await Log.getByText(name,{exact:true}).first().waitFor();
  await Log.getByText('School schedule guide (not verified)',{exact:true}).waitFor();
  assert.ok(await Log.locator('.duty-grid-plan line').count()>0);
  assert.ok(await Log.locator('.duty-grid-unknown line').count()>0);
  const edges=await Log.locator('.duty-grid-unknown line').evaluateAll(lines=>lines.map(l=>[Number(l.getAttribute('x1')),Number(l.getAttribute('x2'))]));
  assert.ok(edges.some(([a])=>a===154));assert.ok(edges.some(([,b])=>b===874));
  await Log.getByRole('checkbox',{name:/School schedule guide/}).uncheck();
  assert.equal(await Log.locator('.duty-grid-plan line').count(),0);
  await Log.getByRole('checkbox',{name:/School schedule guide/}).check();
  await learner.getByRole('button',{name:'Record off-duty / sleeper berth'}).click();
  await learner.getByRole('button',{name:'Add rest interval'}).click();
  assert.equal(await learner.getByRole('button',{name:'Save reviewed rest log'}).isDisabled(),true);
  await learner.getByRole('button',{name:'Cancel',exact:true}).click();
  await learner.getByText('Print daily log & history',{exact:true}).click();
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:10000}),learner.getByRole('button',{name:'Download PDF'}).click()]);
  assert.equal(await download.failure(),null);assert.equal(download.suggestedFilename(),'training-log.pdf');
  await snap('driver-daily-log',1366,844);
  console.log('PASS four-row driver log, non-training review controls and printable PDF download');
 }
 assert.deepEqual(await saved(),before);
 if(id==='ar'){
  const result=await post(ctx,'/api/academy-one',{action:'accountability',op:'list',campusId});
  const {day}=await result.json();
  const file=new DatabaseSync(join(dir,'academy.sqlite'));
  const lesson=day===date?runs[5]:{...runs[0],id:'watch-lesson',date:day,start:'00:00',end:'24:00',unitId:''};
  if(day>=students[0].startDate){
   if(day!==date)
   file.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(lesson.id,lesson.kind,JSON.stringify(lesson),day);
   await page.setViewportSize({width:390,height:844});
   await page.goto(origin+'/?surface=one&accountability=1&campus='+campusId);
   const watch=page.getByRole('region',{name:'Training accountability'});
   await watch.getByLabel('Choose student').selectOption(lesson.studentId);
   await watch.getByLabel('Training block').selectOption(lesson.id);
   await watch.getByText('Start selected activity').click();
   await watch.getByRole('button',{name:'Pause',exact:true}).waitFor();
   await page.reload();
   await watch.getByRole('button',{name:'Pause',exact:true}).click();
   await watch.getByRole('button',{name:'Resume'}).click();
   await watch.getByRole('button',{name:'Pause',exact:true}).waitFor();
   await watch.getByLabel('Activity for start or switch').selectOption('Break');
   await watch.getByRole('button',{name:'Switch to Break'}).click();
   await watch.getByText(/Running · Break/).first().waitFor();
   await watch.getByLabel('Student-visible notes').fill('Observed demonstration');
   await watch.getByText('Finish with assessment').click();
   await watch.getByText('Verify with progress notes').waitFor();
   await watch.getByLabel('Student-visible notes').fill('Next step review');
   page.once('dialog',d=>d.accept());
   await watch.getByText('Verify with progress notes').click();
   await watch.getByText(/1 verified sessions/).waitFor();
   await watch.getByText('Correct interval 1',{exact:true}).click();
   await watch.getByLabel('Corrected active seconds',{exact:false}).fill('0');
   await watch.getByLabel('Student-visible reason and evidence reference').fill('Fictional clock review');
   await watch.getByText('Propose duration correction').click();
   await watch.getByText(/Fictional clock review/).waitFor();
   assert.deepEqual(await saved(),before);
   console.log('PASS mobile instructor observation, pause, resume, sign, no student credit');
  }
  file.close();
 }
 if(id==='jm')await (await import('./mobile-menu.mjs')).checkMenu(ctx,origin);
 if(id==='jm'){managerState=await ctx.storageState();managerPassword=password;}
 await openModules(ctx,id==='jm'?'Campus manager':'Instructor');
 await ctx.close();
 }
 for(const [index,role] of [...extra,'Owner'].entries()){
  const ctx=role==='Owner'?owner:await browser.newContext();
  if(role!=='Owner'){
   const invite=await (await post(owner,'/api/accounts/invite',{staffId:'extra'+index})).json();
   assert.equal((await post(ctx,'/api/auth/activate',{token:invite.link.split('#token=')[1],password:crypto.randomUUID()})).status(),200);
  }
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  const expected=availableSchoolSections(role).flatMap(s=>s.pages.map(q=>q.label));
  if(role==='Enrollment specialist'){
   assert.equal((await ctx.request.get(origin+'/api/billing?purpose=invoice&studentId=s0')).status(),403);
   assert.equal((await ctx.request.get(origin+'/api/billing?studentId=s0')).status(),200);
   assert.equal((await ctx.request.get(origin+'/api/outreach?campusId=south')).status(),403);
   assert.equal((await post(ctx,outreachPath,{action:'add',event:testEvent})).status(),403);
   assert.equal((await post(ctx,outreachPath,{action:'respond',eventId:outreachId,status:'Accept'})).status(),200);
   const r=await (await ctx.request.get(origin+outreachPath)).json();assert.ok(r.events.find(x=>x.id===outreachId).responses.some(x=>x.mine&&x.status==='Accept'));
   await page.goto(origin+'/?view=calendar&campus='+campusId);
   const eventRow=page.locator('.vault-doc-row').filter({has:page.getByText(testEvent.name,{exact:true})});
   await eventRow.waitFor();
   const responseSelect=eventRow.getByRole('combobox',{name:'My response'});
   await responseSelect.waitFor();
   assert.equal(await responseSelect.inputValue(),'Accept');
  }
  await page.goto(origin+'/?signature=1&view=courses');
  await page.locator('.sg-side').getByLabel('All tools').click();
  assert.deepEqual(await page.locator('.sg-sheet details button:not([aria-pressed])').allTextContents(),expected);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.classroom-history').count(),Number(expected.includes('Take Attendance')));
  await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/records'&&r.status()===200),page.goto(origin+'/?classic=1&view=courses')]);
  await page.locator('.sg-shell').waitFor();
  await page.locator('.task-extras>summary').click();
  await page.locator('.modebar').waitFor();
  assert.equal(await page.locator('.app-sidebar').count(),0);
  assert.equal(await page.getByText('Signature Workspace',{exact:true}).count(),0);
  await page.locator('.modebar').getByText('YOUR SAVED SCHOOL RECORDS').waitFor();
  assert.equal(await page.locator('.classroom-history').count(),Number(expected.includes('Take Attendance')));
  await page.keyboard.press('Control+k');
  for(const label of expected){
   await page.locator('#quick-find-input').fill(label);
   await page.locator('.quick-find-results').getByText(label,{exact:true}).first().waitFor();
  }
  if(role==='Owner'){
   await page.goto(origin+'/?view=setup&campus='+campusId);
   const launch=page.getByRole('region',{name:'Owner school launch acceptance'});
   await launch.waitFor();
   assert.equal(await launch.locator('.launch-summary>span').filter({hasText:'Campus locations missing'}).locator('strong').innerText(),'0');
   assert.equal(await launch.getByRole('button',{name:'Review',exact:true}).count(),15);
   assert.equal(await launch.getByRole('button',{name:'Review',exact:true}).filter({visible:true}).count(),15);
   // Verify the separate student UI with a synthetic authorization and actual browser session.
   const consent=await owner.request.post(origin+'/api/files',{headers:{Origin:origin},multipart:{studentId:'s0',category:'Student portal authorization',file:{name:'fictional-consent.txt',mimeType:'text/plain',buffer:Buffer.from('Fictional test-only student portal consent')}}});
   assert.equal(consent.status(),200,await consent.text());
   const proof=await consent.json();
   const ownRecord=(await (await owner.request.get(origin+'/api/records')).json()).records.find(x=>x.id==='s0');
   assert.ok(ownRecord);
   const historyDb=new DatabaseSync(join(dir,'academy.sqlite'));
   const h={kind:'theory-history',id:'historical-class',name:'Fictional prior theory',campusId,studentIds:['s0'],status:'Manager attested',averagePercent:90,result:'Satisfactory',practiceTests:{Knowledge:6,Air:6,Combination:6}};
   historyDb.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(h.id,h.kind,JSON.stringify(h),date);
   historyDb.close();
   const file=await owner.request.post(origin+'/api/files',{headers:{Origin:origin},multipart:{studentId:'s0',category:'Other',file:{name:'fictional-history.txt',mimeType:'text/plain',buffer:Buffer.from('fictional test document')}}});
   assert.equal(file.status(),200,await file.text());
   const evidence=await file.json();
   const saveConsent=await post(owner,'/api/records',{records:[{...ownRecord,documents:[...(ownRecord.documents||[]).filter(d=>d.key!==proof.key),{...proof,verified:true},{...evidence,verified:false}]}]});
   assert.equal(saveConsent.status(),200,await saveConsent.text());
   const source={id:'academic:s0:9',kind:'academic-review',name:'Completed program',category:'Completed program',date:'2026-12-16',studentId:'s0',campusId,reference:'Example archive',documentKey:evidence.key,confirm:true,status:'Verified source'};
   const submitSource=()=>post(owner,'/api/records',{records:[source]});
   const resultSource=await submitSource();assert.equal(resultSource.status(),200,await resultSource.text());
   assert.equal((await submitSource()).status(),409);
   const documentRequest=await post(owner,'/api/student/requests',{action:'request',studentId:'s0',categories:['Enrollment agreement']});
   assert.equal(documentRequest.status(),200,await documentRequest.text());
   const invitation=await post(owner,'/api/student/admin',{action:'invite',studentId:'s0',consentKey:proof.key,approvedAuthorization:true});
   assert.equal(invitation.status(),200,await invitation.text());
   const studentContext=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/New_York'});
   const login=await post(studentContext,'/api/auth/activate',{token:(await invitation.json()).activationLink.split('#token=')[1],password:crypto.randomUUID()});
   assert.equal(login.status(),200,await login.text());
   const studentDB=new DatabaseSync(join(dir,'academy.sqlite'));
   studentDB.prepare("INSERT INTO billing_charges(id,owner,campus,student,amount_cents,description,category,due_date,status,created,created_by) VALUES('example-fee','academy-owner',?,'s0',8500,'Sample training','Tuition',?,'Open',?,'test')").run(campusId,date,date);
   studentDB.prepare("INSERT INTO billing_payments(id,owner,campus,student,charge_id,provider,source,amount_cents,status,created,created_by) VALUES('example-remittance','academy-owner',?,'s0','example-fee','WIOA','Manual',8500,'Confirmed',?,'fixture')").run(campusId,date);
   studentDB.close();
   const studentPage=await studentContext.newPage();
   studentPage.setDefaultTimeout(8000);
   studentPage.on('pageerror',e=>errors.push('student '+e.message));
   await studentPage.goto(origin+'/student');
   await studentPage.getByRole('heading',{name:'My Training',exact:true}).waitFor();
   await studentPage.getByText('Live User Guide · Students').click();
   await studentPage.getByText('Start here · My Training').waitFor();
   assert.equal((await studentContext.request.get(origin+'/api/resources/student.pdf')).status(),200);
   assert.equal((await studentContext.request.get(origin+'/api/resources/owner.pdf')).status(),403);
   if(process.env.SAMPLE_GUIDES)await studentPage.locator('.student-guide').screenshot({path:process.env.SAMPLE_GUIDES+'/Student.png'});
   await studentPage.getByText('Live User Guide · Students').click();
   await studentPage.getByRole('region',{name:'Academy One student workspace'}).getByRole('button',{name:'Goals & achievements'}).click();
   await studentPage.getByRole('heading',{name:'Verified milestones'}).waitFor();
   await studentPage.getByRole('region',{name:'Academy One student workspace'}).getByRole('button',{name:'Confirm schedule'}).click();
   await studentPage.getByRole('heading',{name:'Published rotation acknowledgments'}).waitFor();
   await studentPage.getByRole('region',{name:'Academy One student workspace'}).getByRole('button',{name:'Training log'}).click();
   const statement=studentPage.getByRole('region',{name:'Training accountability'});
   await statement.getByRole('combobox',{name:'Concern',exact:true}).selectOption('Training quality');
   await statement.getByRole('textbox',{name:'Statement',exact:true}).fill('Fictional review');
   await statement.getByText('Submit to management').click();
   await statement.getByText(/Training quality · Submitted/).waitFor();
   await studentPage.getByRole('heading',{name:'My hours',exact:true}).waitFor();
   await studentPage.getByText('North Carolina Class A · 160 hours',{exact:true}).waitFor();
   const studentData=await (await studentContext.request.get(origin+'/api/student/portal')).json();
   assert.equal(studentData.student.theory.historicalAverage,90);
   assert.equal(studentData.student.theory.historicalPracticeTests,18);
   assert.equal(studentData.student.theory.reviewedRecords[0].category,'Completed program');
   assert.equal(studentData.student.theory.finalScore,null);
   await studentPage.getByText(/Historical course average 90%/).waitFor();
   console.log('PASS authenticated historical review, duplicate denial and student portal readback');
   assert.equal(studentData.student.hours.classroom,32);
   assert.deepEqual(studentData.student.sourceAttendance,{asOf:'2026-12-25',credited:136,offered:144,recordedThroughDate:48,difference:88});
   assert.ok(!JSON.stringify(studentData.student).includes('PRIVATE synthetic review note'));
   await studentPage.getByText('PoliSchool credited attendance: 136 h',{exact:true}).waitFor();
   assert.equal((await studentContext.request.get(origin+outreachPath)).status(),401);
   assert.equal(studentData.student.targets.classroom,50);
   const classroomHour=studentPage.locator('.student-self-hours').filter({hasText:'Classroom'});
   await classroomHour.waitFor();
   const classroomText=await classroomHour.innerText();
   assert.match(classroomText,/32\s+hours\s+recorded\s*\/\s*50\s+planned/);
   await studentPage.getByRole('heading',{name:'My enrollment documents',exact:true}).waitFor();
   await studentPage.getByRole('heading',{name:'My knowledge checks',exact:true}).waitFor();
   await studentPage.getByRole('heading',{name:'Tuition & payments',exact:true}).waitFor();
   await studentPage.getByRole('heading',{name:'Get job-ready with Driver Pulse',exact:true}).waitFor();
   const ownDocuments=studentPage.locator('#my-financial-documents');
   await ownDocuments.getByText('Receipt PDF',{exact:true}).waitFor();
   assert.equal(await ownDocuments.getByText('Export matches').count(),0);
   assert.equal(await ownDocuments.getByText('Email secure portal link').count(),0);
   const [ownInvoice]=await Promise.all([studentPage.waitForEvent('download'),ownDocuments.getByText('Invoice PDF',{exact:true}).click()]);
   assert.equal(await ownInvoice.failure(),null);
   assert.equal((await studentContext.request.get(origin+'/api/billing?purpose=documents')).status(),401);
   const published=studentPage.getByRole('region',{name:'Published group schedule'});
   await published.getByText('2026-12-28 · 07:00–11:00').waitFor();
   assert.equal(await studentPage.locator('.sg-shell').count(),0,'Student must never mount staff shell');
   assert.equal(await studentPage.getByText('Other campus',{exact:true}).count(),0);
   assert.equal((await studentContext.request.get(origin+'/api/records')).status(),401);
   await studentPage.getByLabel('PDF or photo (10 MB maximum)',{exact:true}).setInputFiles({name:'fictional-requested-agreement.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% synthetic document only\n%%EOF')});
   const [uploadResponse]=await Promise.all([studentPage.waitForResponse(r=>r.url()===origin+'/api/files'&&r.request().method()==='POST'),studentPage.getByRole('button',{name:'Upload securely',exact:true}).click()]);
   assert.equal(uploadResponse.status(),200,await uploadResponse.text());
   assert.equal((await uploadResponse.json()).encrypted,true);
   await studentPage.locator('.student-file-panel .reportrow').filter({hasText:'Enrollment agreement'}).getByText('Submitted — review pending',{exact:true}).waitFor();
   const uploadedView=await (await studentContext.request.get(origin+'/api/student/portal')).json();
   assert.equal(uploadedView.student.enrollmentDocuments.find(d=>d.category==='Enrollment agreement').status,'Submitted — review pending');
   await studentPage.screenshot({path:join(out,'student-portal-mobile.png')});
  for(const width of [320,375,390,414,430]){
   await studentPage.setViewportSize({width,height:740});
   assert.ok(await studentPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'studentPage overflow '+width);
  }
   await studentPage.setViewportSize({width:1440,height:960});
   await studentPage.screenshot({path:join(out,'student-portal-desktop.png')});
   console.log('PASS fictional student portal browser: secure documents, NC hours, published windows, study, billing, career, and staff denial');
   await studentContext.close();
  }
  if(role==='Owner'){
   const fixture=new DatabaseSync(join(dir,'academy.sqlite'));
   const remittance={id:'example-invoice',kind:'funding-invoices',studentId:'s0',campusId,ledgerChargeId:'example-fee',invoiceNumber:'EXAMPLE-2',funder:'Training sponsor',amount:85,status:'Issued — manually confirmed',name:'Fictional linked invoice',issueDate:date};
   fixture.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(remittance.id,remittance.kind,JSON.stringify(remittance),date);
   for(const [id,name,location] of [['command-lead-a','Sample One Alpha',campusId],['command-lead-b','Sample One Beta',campusId],['command-lead-c','Sample One Gamma','south'],['command-lead-d','Sample Sequence',campusId]]){
    const lead={id,name,campusId:location,kind:'leads',status:'New inquiry',notes:[]};
    fixture.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(id,lead.kind,JSON.stringify(lead),date);
   }
   fixture.close();
   await setClock(page);
   const docsPage=await ctx.newPage();
   await docsPage.setViewportSize({width:390,height:844});
   await docsPage.goto(origin+'/?view=student-payments&record=s0');
   await docsPage.getByText('Search all authorized accounts',{exact:true}).click();
   await docsPage.getByText('Return to selected student',{exact:true}).waitFor();
   await docsPage.getByLabel('Find financial documents').fill('example-remittance');
   for(const name of ['Receipt PDF','Receipt PDF','Statement PDF']){
    const [file]=await Promise.all([docsPage.waitForEvent('download',{timeout:10000}),docsPage.getByRole('button',{name,exact:true}).click()]);
    assert.equal((await import('node:fs')).readFileSync(await file.path()).subarray(0,5).toString(),'%PDF-');
   }
   await docsPage.close();
   console.log('PASS authorized mobile receipt reprint and statement');
   await (await import('./one-command-browser.mjs')).oneCommands(page,ctx,origin,campusId);
   await (await import('./nexus-browser.mjs')).nexusBrowser(page,ctx,origin,campusId);
   for(const section of enterpriseSections){
    await page.goto(origin+'/?surface=enterprise&section='+section.id+'&campus='+campusId);
    await page.locator('.ent').getByRole('heading',{name:section.id==='research'?'Research findings & reviews':section.name,exact:true,level:1}).waitFor();
    assert.equal(await page.locator('.sg-shell').count(),1);
    assert.equal(await page.locator('.sg-side .ent-department').count(),10);
    await page.locator('.sg-side .sg-nav-children button').first().waitFor();
    assert.ok(await page.evaluate(()=>{const h=document.querySelector('.ent-header'),next=h?.nextElementSibling;return !!next&&h.getBoundingClientRect().bottom<=next.getBoundingClientRect().top+1}),'Department header cannot overlap tools or content');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Department fits the desktop canvas');
    assert.equal(await page.locator('.sg-side').getByText('Departments',{exact:true}).count(),0);
   }
   await page.locator('.sg-side').getByRole('button',{name:'Document Center',exact:true}).click();
   await page.waitForURL(/view=school-knowledge/);
   await page.locator('.sg-side').getByRole('button',{name:'Registrar & Records',exact:true}).click();
   await page.getByRole('heading',{name:'Student records directory'}).waitFor();
   await page.getByLabel('Find a student').fill('no-such-test-student');
   await page.getByText('No students match these filters.').waitFor();
   await page.locator('.sg-side').getByRole('button',{name:'Finance & Funding',exact:true}).click();
   await page.waitForURL(/view=finance/);
   await page.getByLabel('Search students').waitFor();
   await page.getByText(/students · Includes graduates/).waitFor();
   await page.getByRole('button',{name:'Open account',exact:true}).first().waitFor();
   await page.locator('.sg-side').getByRole('button',{name:'Open Funding Approvals',exact:true}).click();
   await page.getByRole('heading',{name:'Student funding register'}).waitFor();
   await page.getByLabel('Search students').fill('no-such-test-student');
   await page.getByText('No students match this search. Try another name or clear the filter.').waitFor();
   console.log('PASS department destinations, registrar search, posted balances and sponsor register');
   await page.goto(origin+'/?surface=enterprise&section=finance&campus='+campusId);
   await page.locator('.ent').getByRole('button',{name:'New item'}).click();
   const editor=page.locator('#enterprise-work-editor');
   await editor.getByLabel('Type').selectOption('Enrollment forecast');
   await editor.getByLabel('Title',{exact:true}).fill('Synthetic planning scenario');
   for(const [i,value] of ['10','1000','500','3001','500','2'].entries())await editor.locator('input[type=number]').nth(i).fill(value);
   await editor.getByText(/Break-even seats 8/).waitFor();
   await editor.getByRole('button',{name:'Save work item'}).click();
   await page.locator('.ent-item').filter({hasText:'Synthetic planning scenario'}).waitFor();
   await page.reload();
   await page.locator('.ent-item').filter({hasText:'Synthetic planning scenario'}).getByRole('button',{name:'Open',exact:true}).click();
   await editor.getByText(/Break-even seats 8/).waitFor();
   await editor.getByRole('button',{name:'Close',exact:true}).click();
   console.log('PASS fictional finance scenario save and reload');
   await page.setViewportSize({width:1100,height:800});
   await page.locator('.sg-side').getByRole('button',{name:'Marketing Studio',exact:true}).click();
   await page.getByRole('region',{name:'Marketing actions'}).waitFor();
   await page.getByRole('button',{name:/Create a campaign/}).click();
   await page.locator('#enterprise-work-editor').getByRole('heading',{name:'New work item'}).waitFor();
   assert.equal(await page.locator('#enterprise-work-editor').getByLabel('Type').inputValue(),'Campaign');
   await page.locator('#enterprise-work-editor').getByRole('button',{name:'Close',exact:true}).click();
   await page.locator('.sg-side').getByRole('button',{name:'Outreach & Partners',exact:true}).click();
   await page.locator('.growthcenter').getByRole('heading',{name:'Organization relationships'}).waitFor();
   assert.equal(new URL(page.url()).searchParams.get('view'),'growth');
   await page.locator('.growthcenter').getByRole('button',{name:'Referrals',exact:true}).click();
   await page.locator('.growthcenter').getByRole('button',{name:'Receive referral',exact:true}).waitFor();
   await page.locator('.sg-side').getByRole('button',{name:'Open Partner List',exact:true}).click();
   await page.getByRole('heading',{name:'Partner List',exact:true,level:1}).waitFor();
   assert.equal(new URL(page.url()).searchParams.get('view'),'partners');
   // Original in-page module shortcuts also update the canonical URL and history.
   await page.locator('.task-extras>summary').click();
   await page.getByRole('navigation',{name:'Funding & Employers tasks'}).getByRole('button',{name:/Outreach Calls/}).click();
   await page.locator('.growthcenter').waitFor();
   assert.equal(new URL(page.url()).searchParams.get('view'),'growth');
   await page.goBack();
   await page.getByRole('heading',{name:'Partner List',exact:true,level:1}).waitFor();
   await page.locator('.sg-side').getByRole('button',{name:'Collapse sidebar',exact:true}).click();
   assert.ok(await page.locator('.sg-side').getByRole('button',{name:'Marketing Studio',exact:true}).isVisible());
   await page.locator('.sg-side').getByRole('button',{name:'Expand sidebar',exact:true}).click();
   await page.goto(origin+'/?surface=enterprise&section=enrollment&campus='+campusId);
   await page.getByRole('heading',{name:'Start or link an application'}).waitFor();
   await page.setViewportSize({width:390,height:844});
   await page.getByText('Check training capacity',{exact:true}).click();
   const forecast=page.locator('.capacity-series');
   await forecast.getByLabel('Students requested').waitFor();
   await forecast.getByLabel('Calendar days').fill('7');
   await forecast.getByLabel('Start',{exact:true}).fill('08:00');
   await forecast.getByLabel('End',{exact:true}).fill('09:00');
   await forecast.getByLabel('Students requested').fill('12');
   assert.equal(await forecast.locator('tbody tr').count(),7);
   await forecast.getByLabel('Exclude weekends').check();
   assert.equal(await forecast.locator('tbody tr').count(),5);
   await forecast.getByLabel('Resource columns').uncheck();
   assert.equal(await forecast.locator('th').count(),4);
   const [download]=await Promise.all([page.waitForEvent('download'),forecast.getByText('Export visible forecast').click()]);
   assert.equal(await download.failure(),null);
   assert.match(download.suggestedFilename(),/^capacity-forecast-/);
   console.log('PASS TITAN mobile capacity report and filtered CSV download');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Enrollment mobile view fits screen');
   await page.setViewportSize({width:1440,height:960});
   console.log('PASS ten Academy Enterprise departments and guided enrollment mobile layout');
  }
  if(role==='Front desk'){
   assert.equal((await ctx.request.get(origin+'/api/billing?purpose=documents')).status(),403);

   await page.goto(origin+'/?surface=enterprise&section=hr&campus='+campusId);
   await page.locator('.sg-shell').waitFor();
   assert.equal(await page.locator('.ent').count(),0);
  }
  await page.goto(origin+'/?surface=one&campus='+campusId);
  const one=page.getByRole('region',{name:'Academy One workspace'});
  await one.getByRole('heading',{name:'Academy One',exact:true}).waitFor();
  assert.equal(await one.getByRole('textbox').count(),1);
  await one.getByRole('button',{name:['Owner','Regional admin'].includes(role)?'Who is falling behind?':'Who sent a message?'}).click();
  await one.getByRole('heading',{name:'From current school records'}).waitFor();
  if(['Owner','Regional admin','Admin assistant'].includes(role)){
   await one.getByText('More tools',{exact:true}).click();
   await one.getByRole('button',{name:'Fleet',exact:true}).click();
   await one.getByRole('heading',{name:'Smart Fleet & Equipment'}).waitFor();
   await one.getByRole('img',{name:/Scan to open/}).waitFor();
  }else assert.equal(await one.getByRole('button',{name:'Fleet',exact:true}).count(),0);
  if(['Owner','Regional admin'].includes(role)){
   await one.getByRole('button',{name:/Digital log/}).click();
   await one.getByLabel('Training block').waitFor();
   if(role==='Owner'&&simulateMonday){
    await one.getByText('Review correction',{exact:true}).click();
    await one.getByLabel('Student-visible reason and evidence reference').fill('Independent fictional review');
    page.once('dialog',d=>d.accept());
    await one.getByText('Approve correction',{exact:true}).click();
    await one.getByText(/Independent fictional review/).waitFor();
    await page.reload();
    await page.getByRole('button',{name:/Digital log/}).click();
    await page.getByText(/Independent fictional review/).waitFor();
    console.log('PASS independent correction decision and reload');
   }
   await one.getByRole('heading',{name:'Student training timer review'}).waitFor();
  }else assert.equal(await one.getByRole('button',{name:/Digital log/}).count(),0);
  assert.equal(await page.locator('.sg-shell').count(),1);
  await openModules(ctx,role);
  if(role==='Owner'){
   await page.goto(origin+'/?view=weekly-staff-reports&campus='+campusId);
   const weekly=page.getByRole('region',{name:'Weekly training evidence'});
   await weekly.getByText('Review weekly training evidence').click();
   await weekly.getByText(/signed sessions/).waitFor();
   await weekly.getByText('Add evidence summary to draft').click();
   await page.getByText(/Campus performance, staffing/).first().waitFor();
   console.log('PASS weekly evidence handoff to manager draft');
   await page.setViewportSize({width:390,height:844});
   await page.goto(origin+'/?surface=command&campus='+campusId);
   await page.getByText('Management Override',{exact:true}).first().click();
   const picker=page.locator('.sg-management').filter({has:page.getByLabel('Find a record')}).first();
   await picker.getByLabel('Record',{exact:true}).selectOption('s1');
   await picker.getByLabel('Proposed change').selectOption('Graduated');
   await picker.getByLabel('Reason',{exact:true}).fill('Prior school decision');
   await picker.getByLabel('Management notes').fill('Synthetic review example');
   await picker.getByLabel('Deferred work',{exact:false}).fill('Check registrar ledger');
   await picker.getByLabel(/I confirm this change/).check();
   await picker.getByRole('button',{name:'Save decision'}).click();
   await page.getByText(/Deferred management work/).first().waitFor();
   await page.reload();
   await page.getByText(/Deferred management work/).first().click();
   await page.getByText(/Avery Brooks · School graduation · Check registrar ledger/).first().waitFor();
   assert.equal((await (await ctx.request.get(origin+'/api/records')).json()).records.find(r=>r.id==='s1').status,'Yard');
   console.log('PASS mobile management graduation and deferred queue after reload');

  }
  await ctx.close();
 }
 const managerCtx=await browser.newContext({storageState:managerState});
 await (await import('./task-first-browser.mjs')).taskFirst(managerCtx,origin);
 await (await import('./student-save-browser.mjs')).studentSave(managerCtx,origin,dir,managerPassword);
 await managerCtx.close();
 assert.deepEqual(errors,[]);
 console.log('PASS single Signature workspace, legacy links and staff parity');
}finally{await browser?.close();server.kill('SIGTERM');rmSync(dir,{recursive:true,force:true});}



