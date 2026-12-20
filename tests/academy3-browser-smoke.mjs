// Optional local browser validation. Requires Playwright and a Chromium executable.
// Uses only a temporary local server and synthetic school records; never production sessions.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const dir=mkdtempSync(join(tmpdir(),'academy-browser-')),origin='http://127.0.0.1:4177';
const env={...process.env,ACADEMY_DATA_DIR:dir,PUBLIC_ORIGIN:origin,PORT:'4177',RECORDS_ENCRYPTION_KEY:'ef'.repeat(32),NODE_ENV:'test',ACADEMY_TEST:'false'};
const setup=spawnSync(process.execPath,['dist-server/setup-owner.js','owner@test.example'],{env,encoding:'utf8'});assert.equal(setup.status,0);
const token=setup.stdout.split('#token=')[1].trim();
const server=spawn(process.execPath,['dist-server/index.js'],{env,stdio:'ignore'});let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({executablePath:process.env.ACADEMY_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const activation=await context.request.post(origin+'/api/auth/activate',{headers:{Origin:origin},data:{token,password:'synthetic browser test strong password'}});assert.equal(activation.status(),200);
 const seeded=await context.request.post(origin+'/api/records',{headers:{Origin:origin},data:{records:[{id:'local-campus',kind:'campuses',name:'Fictional campus',status:'Active'},{id:'local-fleet',kind:'fleet',name:'Fictional training unit',campusId:'local-campus',status:'Out of service'}]}});assert.equal(seeded.status(),200);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);await page.getByRole('button',{name:/^Notifications/}).waitFor();
 await page.getByRole('button',{name:/^Notifications/}).click();await page.getByRole('dialog',{name:'Notifications'}).waitFor();
 await page.getByText('A training vehicle is out of service',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Mark read',exact:true}).click();await page.getByRole('button',{name:'Mark unread',exact:true}).waitFor();
 await page.getByRole('button',{name:'Settings → Notifications',exact:true}).click();await page.getByRole('button',{name:'Save preferences',exact:true}).waitFor();
 await page.getByLabel('Time zone',{exact:true}).fill('America/Chicago');await page.getByRole('button',{name:'Save preferences',exact:true}).click();await page.getByText('Notification preferences saved.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Close notifications'}).click();
 await page.getByRole('button',{name:'Install Academy OS'}).click();await page.getByText('iPhone:',{exact:true}).waitFor();
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 const cached=await page.evaluate(async()=>{const keys=await caches.keys();const result=[];for(const key of keys)for(const req of await(await caches.open(key)).keys())result.push(new URL(req.url).pathname);return result;});
 assert(cached.includes('/offline.html'));assert(cached.every(p=>p==='/offline.html'||p==='/favicon.svg'||p.startsWith('/icons/')));
 await context.setOffline(true);await page.goto(origin+'/student');await page.getByRole('heading',{name:'You’re offline'}).waitFor();
 await context.setOffline(false);assert.deepEqual(errors,[]);console.log('PASS: 390px mobile browser, notification history/read/preferences, installation guidance, public-only cache and offline navigation. Chromium emulation only; physical Safari/Android/push tests remain.');
}finally{await browser?.close();server.kill('SIGTERM');rmSync(dir,{recursive:true,force:true});}
