import assert from 'node:assert/strict';

// Traverse rendered controls independently of the deep-link list.
export async function checkSidebar(ctx,origin,role){
 const tab=await ctx.newPage();
 tab.setDefaultTimeout(7000);
 const errors=[];
 tab.on('pageerror',e=>errors.push(e.message));
 await tab.goto(origin+'/?surface=one');
 const nav=tab.locator('.sg-side nav');
 await nav.waitFor();
 const seen=new Set();
 async function visit(button){
  const label=await button.getAttribute('aria-label');
  await button.click();
  const query=new URL(tab.url()).searchParams;
  const key=query.get('view')||(query.has('section')?'enterprise-'+query.get('section'):query.get('surface'));
  assert.ok(key,role+' missing route '+label);
  assert.ok(!seen.has(key),role+' duplicate destination '+label+' '+key);
  seen.add(key);
  assert.equal(await button.getAttribute('aria-current'),'page',role+' '+label);
  if(query.has('view'))await tab.locator('.titlebar h1').first().waitFor();
  if(query.get('surface')==='enterprise')await tab.locator('.ent-header h1').waitFor();
  assert.equal(await tab.locator('.sg-shell').count(),1);
 }
 const links=nav.locator(':scope > button:not([aria-label="All tools"])');
 for(let i=0;i<await links.count();i++)await visit(links.nth(i));
 const groups=nav.locator('.sg-nav-group');
 for(let i=0;i<await groups.count();i++){
  const group=groups.nth(i),parent=group.locator('.sg-nav-parent');
  if(await group.locator('.sg-nav-expand').count())await visit(parent);
  else if(await parent.getAttribute('aria-expanded')!=='true')await parent.click();
  const children=group.locator('.sg-nav-children');
  await children.waitFor({state:'attached'});
  const buttons=children.locator('button');
  for(let j=0;j<await buttons.count();j++)await visit(buttons.nth(j));
 }
 const last=tab.url();
 await tab.goBack();
 assert.notEqual(tab.url(),last);
 await tab.goForward();
 assert.equal(tab.url(),last);
 assert.deepEqual(errors,[]);
 console.log('PASS sidebar clicks',role,seen.size);
 await tab.close();
}
