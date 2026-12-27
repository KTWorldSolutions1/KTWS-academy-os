import assert from 'node:assert/strict';
export async function checkMenu(ctx,origin){
 const mobile=await ctx.browser().newContext({storageState:await ctx.storageState(),isMobile:true,hasTouch:true,viewport:{width:320,height:640}});
 const page=await mobile.newPage();
 page.setDefaultTimeout(6000);
 await page.goto(origin+'/?surface=command&campus=north');
 const top=ctx.browser().browserType().name()==='chromium'?47:0;
 if(top){
 const cdp=await mobile.newCDPSession(page);
 await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
 }
 const menu=page.locator('.sg-mobile'),drawer=page.locator('dialog[aria-label="Navigation"]');
 await menu.waitFor();
 for(const width of [320,375,390,414,430]){
  await page.setViewportSize({width,height:640});
  const rect=await menu.boundingBox();
  assert.ok(rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.y>=top);
  await page.locator('.sg-notify>button').tap();
  await page.getByLabel('Close notifications').tap();
  await menu.tap();
  await drawer.getByLabel('Close drawer').tap();
  await menu.tap();
  await drawer.locator('.sg-nav-expand').last().tap();
  assert.ok(await drawer.evaluate(d=>d.scrollTop>0&&d.scrollWidth<=d.clientWidth));
  await drawer.getByRole('button',{name:'Students',exact:true}).first().tap();
  await drawer.waitFor({state:'hidden'});
  await menu.tap();
  await drawer.getByRole('button',{name:'All tools',exact:true}).tap();
  await page.locator('dialog[aria-label="All tools"] summary').first().tap();
  await page.getByLabel('Close drawer').tap();
 }
 for(const route of ['surface=command','surface=enterprise&section=enrollment','surface=enterprise&section=office','view=students','view=courses','view=weekly-staff-reports','surface=one']){
  await page.goto(origin+'/?'+route+'&campus=north');
  await menu.waitFor();
  await page.locator(route.startsWith('view')?'.titlebar h1':route.includes('enterprise')?'.ent-header h1':'.sg-main').first().waitFor();
  for(const width of [320,375,390,414,430]){
   await page.setViewportSize({width,height:640});
   await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
   await page.waitForTimeout(100);
   const data=await menu.evaluate(m=>{
    const r=m.getBoundingClientRect(),doc=document.documentElement;
    return [doc.scrollWidth-innerWidth,r.y,m.contains(document.elementFromPoint(r.x+22,r.y+22))];
   });
   assert.ok(data[0]<=1&&data[1]>=top&&data[2],route+' '+width+' '+data);
  }
  await menu.tap();
  await drawer.getByLabel('Close drawer').tap();
 }
 console.log('PASS mobile navigation');
 await mobile.close();
}
