import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {join} from 'node:path';
export async function studentSave(ctx,origin,dir,password){
 const fixture=new DatabaseSync(join(dir,'academy.sqlite'));
 const cohort={id:'save-class',campusId:'north',name:'Fictional winter cohort',kind:'classes',status:'In progress',program:'Class A - Winter',capacity:25,startDate:'2026-12-01'};
 fixture.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,?)").run(cohort.id,cohort.kind,JSON.stringify(cohort),new Date().toISOString());
 const before=JSON.parse(fixture.prepare("SELECT payload FROM records WHERE id='s11'").get().payload);
 assert.ok(before.sessions.length>=6);
 fixture.close();
 const page=await ctx.newPage();
 page.setDefaultTimeout(7000);
 page.on('pageerror',e=>console.log(e.message.slice(0,120)));
 const url=origin+'/?view=students&record=s11';
 await page.goto(url);
 const modal=page.locator('.modal form'),button=modal.getByRole('button',{name:'Save record'});
 const edit=()=>page.getByRole('button',{name:'Edit record',exact:true}).first().click();
 await edit();
 const status=modal.getByLabel('Status',{exact:true});
 const hours=modal.getByLabel(/Reported classroom/);
 const fields={campusId:'north',classId:'save-class',name:'Fictional Save',studentNumber:'FIC110',email:'edited11@example.test',phone:'3365550110',address:'11 Example St',city:'Greensboro',state:'NC',zip:'27401',program:'Class A - Winter',cohort:'Fictional winter cohort',fundingType:'Cash',registrationStatus:'Enrolled',reportedClassroomHours:45.75,yardClearance:'Not cleared',owner:'Example Staff',sponsor:'Self',tuition:'4000',targetTheory:'51',targetYard:'51',targetRoad:'61',targetRoadDriving:'21',targetRoadObservation:'40',targetNightDriving:'3'};
 // Keep the legacy student-profile assertions scoped to the main profile
 // fields. Management-only lifecycle controls are intentionally in a separate
 // fieldset and have their own API/roster regression coverage.
 const labels=modal.locator(':scope > .formgrid label');
 await modal.getByLabel('Name / title').fill(fields.name);
 const keys=['campusId','studentNumber','email','phone','address','city','state','zip','program','classId','cohort','fundingType','registrationStatus','reportedClassroomHours','yardClearance','owner','sponsor','tuition','targetTheory','targetYard','targetRoad','targetRoadDriving','targetRoadObservation','targetNightDriving'];
 assert.equal(await labels.count(),keys.length);
 for(const [i,key] of keys.entries()){
  if(!(key in fields))continue;
  const input=labels.nth(i).locator('input,select');
  if(await input.evaluate(el=>el.tagName==='SELECT'))await input.selectOption({value:fields[key]});
  else await input.fill(String(fields[key]));
 }
 await status.selectOption('Graduated');
 await modal.getByLabel('Reason',{exact:true}).fill('Fictional school file');
 await modal.getByLabel('Management notes').fill('Fictional graduation');
 await modal.getByLabel('Documented graduation date',{exact:false}).fill('2026-12-18');
 await modal.getByRole('checkbox').check();
 const save=async()=>{
  const response=page.waitForResponse(r=>r.url()===origin+'/api/records'&&r.request().method()==='POST');
  await button.click();
  const r=await response;
  if(!r.ok())console.log('Profile response',r.status(),(await r.text()).slice(0,140));
  return r.status();
 };
 assert.equal(await save(),409);
 const rejected=(await (await ctx.request.get(origin+'/api/records')).json()).records;
 assert.equal(rejected.find(x=>x.id==='s11').reportedClassroomHours,before.reportedClassroomHours);
 assert.ok(!rejected.some(x=>x.id==='decision:s11:School graduation'));
 assert.equal(await hours.inputValue(),'45.75');
 await modal.getByLabel('Evidence reference').fill('School file 11');
 await modal.getByLabel('Deferred follow-up').fill('Check original');
 assert.equal(await save(),200);
 await modal.waitFor({state:'hidden'});
 const post=(path,data)=>ctx.request.post(origin+path,{headers:{Origin:origin},data});
 const check=async()=>{
  await page.reload();
  await page.locator('.s360-block h3').filter({hasText:'Graduated — testing pending'}).waitFor();
  await edit();
  assert.equal(await modal.getByLabel('Name / title').inputValue(),fields.name);
  for(const [i,key] of keys.entries()){
   assert.equal(await labels.nth(i).locator('input,select').inputValue(),String(fields[key]),'Reopened '+key);
  }
  assert.equal(await hours.inputValue(),'45.75');
  assert.equal(await status.inputValue(),'Graduated');
  await page.getByLabel('Close form').click();
  const rows=(await (await ctx.request.get(origin+'/api/records')).json()).records;
  const db=new DatabaseSync(join(dir,'academy.sqlite'),{readOnly:true});
  try{
   const get=id=>JSON.parse(db.prepare('SELECT payload FROM records WHERE id=?').get(id).payload);
   for(const profile of [get('s11'),rows.find(x=>x.id==='s11')]){
    for(const [key,value] of Object.entries(fields))assert.equal(profile[key],value,key);
    assert.equal(profile.status,'Classroom');
    assert.deepEqual(profile.sessions,before.sessions);
   }
   const school=get('decision:s11:School graduation');
   assert.equal(school.history.length,1);assert.equal(school.next,'Graduated');
   assert.equal(school.effectiveDate,'2026-12-18');
   assert.equal(school.status,'Deferred');
  }finally{db.close()}
 };
 await check();
 await page.locator('.drawer .tabs').getByText('Notes',{exact:true}).click();
 await page.locator('textarea[name=note]').fill('Fictional administrative note');
 await page.getByRole('button',{name:'Save note',exact:true}).click();
 await page.locator('.note').filter({hasText:'Fictional administrative note'}).waitFor();
 assert.equal((await post('/api/auth/logout',{})).status(),200);
 assert.equal((await ctx.request.get(origin+'/api/records')).status(),401);
 assert.equal((await post('/api/auth/login',{email:'jm@example.test',password})).status(),200);
 await page.setViewportSize({width:390,height:844});
 await check();
 await edit();
 await hours.fill('0');
 assert.equal(await save(),200);
 await modal.waitFor({state:'hidden'});
 await page.reload();
 await page.getByText(/Separately reported classroom time · 0 h/).first().waitFor();
 await edit();
 assert.equal(await status.inputValue(),'Graduated');
 assert.equal(await hours.inputValue(),'0');
 await hours.fill('45.75');
 assert.equal(await save(),200);
 await modal.waitFor({state:'hidden'});
 await check();
 const rows=(await (await ctx.request.get(origin+'/api/records')).json()).records;
 assert.equal(rows.find(x=>x.id==='s11').notes.at(-1).text,'Fictional administrative note');
 console.log('PASS manager Edit Record retained rejected draft, verified graduation and profile fields in database, API and UI after refresh and reauthentication');
 const billing=new DatabaseSync(join(dir,'academy.sqlite'));
 try{
  const at='2026-12-27';
  billing.prepare("INSERT INTO billing_charges(id,owner,campus,student,amount_cents,description,category,due_date,status,created,created_by) VALUES('cohort-example','academy-owner','north','s11',300000,'Fictional tuition','Tuition',?,'Open',?,'test')").run(at,at);
  const summary=await ctx.request.get(origin+'/api/billing?purpose=cohort-tuition');
  assert.equal(summary.status(),200);
  const summaryData=await summary.json();
  assert.ok(summaryData.accounts.every(x=>x.campus==='north'));
  assert.equal(summaryData.accounts.find(x=>x.student==='s11').assessed,300000);
  await page.goto(origin+'/?view=classes');
  const card=page.locator('.classcard').filter({hasText:'Fictional winter cohort'});
  await card.getByText('$3,000.00',{exact:true}).first().waitFor();
  assert.match(await card.innerText(),/1 enrolled · 0 active/);
  billing.prepare("INSERT INTO billing_payments(id,owner,campus,student,charge_id,provider,source,amount_cents,status,created,created_by) VALUES('cohort-receipt','academy-owner','north','s11','cohort-example','Cash','Manual',75000,'Confirmed',?,'fixture')").run(at);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await card.getByText('$2,250.00',{exact:true}).waitFor();
  await card.getByRole('button',{name:'View roster'}).click();
  await page.locator('.drawer .tuition-summary').getByText('$750.00',{exact:true}).waitFor();
  await page.goto(url);
  await page.locator('.student-360 .tuition-summary').getByText('$2,250.00',{exact:true}).waitFor();
  await page.locator('.student-360 .att-record > summary').first().click();
  const packet=page.locator('.student-360 .att-record .training-packet').first();
  await packet.locator('summary').click();
  await packet.locator('select').selectOption(before.sessions?.length?'Full history':'Blank');
  const download=page.waitForEvent('download');
  await packet.getByText('Download PDF',{exact:true}).click();
  const {PDFDocument}=await import('pdf-lib');
  const pdf=await PDFDocument.load(await (await import('node:fs/promises')).readFile(await (await download).path()));
  assert.ok(pdf.getPageCount()>0);
  console.log('PASS mobile PDF download');
  console.log('PASS mobile class, scoped tuition, refreshed receipts and Student 360 agree');
 }finally{billing.close()}
 await page.close();
}
