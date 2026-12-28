import assert from 'node:assert/strict';
import {articles,frequency} from '../lib/live-guide.ts';
export async function guideCheck(ctx,origin,role){
 const tab=await ctx.newPage();
 tab.setDefaultTimeout(10000);
 const errors=[];
 tab.on('pageerror',e=>errors.push(e.message));
 await tab.goto(origin+'/?surface=one&campus=north');
 const guide=tab.getByRole('dialog',{name:'Live User Guide'});
 const launch=tab.locator('.academy-help-launch');
 await launch.click();
 await guide.getByText('Start here · '+role,{exact:true}).waitFor();
 const list=articles(role);
 const {resourceIds}=await import('../lib/resource-policy.ts');
 const allowed=resourceIds(role);
 await guide.getByText('Employee Resource Center',{exact:true}).click();
 const section=guide.locator('#employee-resources');

 for(const item of ['owner','campus-manager','administrative-assistant','classroom-instructor','yard-road-instructor','enrollment-specialist','finance','manual','getting-started','executive','package']){
  const f=item+(item==='package'?'.zip':'.pdf');
  const res=await ctx.request.get(origin+'/api/resources/'+f);
  assert.equal(res.status(),allowed.includes(item)?200:403,f+' '+role);
  if(res.ok()){
   const bytes=await res.body();
   if(item==='package'){
    const keys=Object.keys((await import('fflate')).unzipSync(bytes));
    assert.ok(keys.length>=1&&keys.every(k=>allowed.includes(k.slice(0,-4))));
   }else assert.equal(bytes.subarray(0,4).toString(),'%PDF');
  }
 }
 if(process.env.SAMPLE_GUIDES){
  await section.scrollIntoViewIfNeeded();
  await section.screenshot({path:process.env.SAMPLE_GUIDES+'/'+role+'.png'});
 }
 await guide.getByText('Employee Resource Center',{exact:true}).click();
 console.log('PASS resource permissions and ZIP',role);
 assert.deepEqual((await guide.locator('[data-guide-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.guideId))).sort(),list.map(x=>x.id).sort(),role);
 await guide.getByText('Master System Directory',{exact:true}).waitFor();
 await guide.getByRole('combobox',{name:'Task type'}).selectOption('Daily');
 assert.equal(await guide.locator('[data-guide-id]').count(),list.filter(x=>frequency(x.id)==='Daily').length);
 await guide.getByRole('combobox',{name:'Task type'}).selectOption('');
 await guide.getByText('What are you trying to do?',{exact:true}).click();
 if(role==='Campus manager'&&process.env.GUIDE_SAMPLE){
  await guide.getByText('Record attendance or print daily logs',{exact:true}).scrollIntoViewIfNeeded();
  await guide.screenshot({path:process.env.GUIDE_SAMPLE});
 }
 await guide.getByText('What does this page do?',{exact:true}).click();
 await guide.getByRole('heading',{name:'Academy One',exact:true}).waitFor();
 await guide.getByText('Walk me through it').click();
 await guide.getByText('Next step').click();
 await guide.getByText('Bookmark',{exact:true}).click();
 await guide.getByText('Guide home',{exact:false}).click();
 await guide.getByText('Bookmarks and recent instructions').click();
 await guide.getByText('Clear recent instructions').click();
 await tab.keyboard.press('Escape');
 if(role==='Owner'){
  const examples=[['How do I check training capacity?','dept.enrollment'],['How do I print a daily log?','courses'],['How do I check class tuition?','classes'],['How do I enroll a student?','dept.enrollment'],['How do I record training hours?','courses'],['How do I graduate a student?','students'],['How do I prepare a WIOA invoice?','funding-invoices'],['How do I generate my weekly report?','weekly-staff-reports'],['What does this page do?','one']];
  for(const [question,id] of examples){
   await tab.keyboard.press('Alt+j');
   const panel=tab.getByRole('dialog',{name:'Academy One commands'});
   await panel.getByLabel('Command',{exact:true}).fill(question);
   await panel.getByText('Run command',{exact:true}).click();
   await guide.getByRole('heading',{name:list.find(x=>x.id===id).title,exact:true}).waitFor();
   await tab.keyboard.press('Escape');
  }
 }
 await tab.setViewportSize({width:390,height:844});
 await launch.click();
 await guide.getByLabel('What do you need?').fill('training');
 await guide.locator('[data-guide-id]').first().waitFor();
 assert.ok(await guide.evaluate(d=>d.scrollWidth<=d.clientWidth+1),role+' mobile guide overflow');
 await guide.getByLabel('What do you need?').fill('');
 await tab.keyboard.press('Escape');
 await tab.setViewportSize({width:1440,height:900});
 if(role==='Owner'&&process.env.ACADEMY_GUIDE_LINKS==='1'){
  for(const a of list){
   await launch.click();
   const back=guide.getByText('Guide home',{exact:false});
   if(await back.count())await back.click();
   await guide.locator('[data-guide-id="'+a.id+'"]').click();
   await guide.locator('.guide-open').click();
   const q=new URL(tab.url()).searchParams;
   const actual=q.get('view')||(q.has('section')?'dept.'+q.get('section'):q.get('surface'));
   assert.equal(actual,a.id,a.title);
   if(q.has('view'))await tab.locator('.titlebar h1').first().waitFor();
   if(q.has('section'))await tab.locator('.ent-header h1').waitFor();
  }
  console.log('PASS live guide destinations',list.length);
 }
 if(['Admin assistant','Enrollment specialist','Front desk'].includes(role)){
  await tab.locator('.sg-side .sg-logo').click();
  const home=tab.getByRole('region',{name:'My work today'});
  await home.waitFor();
  assert.equal(new URL(tab.url()).searchParams.get('view'),role==='Enrollment specialist'?'leads':role==='Front desk'?'calendar':'overview');
  if(!await home.getByRole('button',{name:'All tasks'}).isVisible())await home.locator(':scope > details > summary').click();
  await home.getByRole('button',{name:'All tasks'}).click();
  await tab.locator('.titlebar h1').first().waitFor();
  assert.equal(new URL(tab.url()).searchParams.get('view'),'tasks');
 }
 assert.deepEqual(errors,[]);
 await tab.close();
 console.log('PASS live guide scope, walkthrough and phone layout',role);
}
