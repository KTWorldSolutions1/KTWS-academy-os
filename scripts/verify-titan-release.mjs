// Run after the existing production smoke check. Read only, no browser session.
import {VersionMismatch,requireStableRelease} from './release-stability.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {growthRoutes} from '../lib/catalyst.ts';
const [expected,dist='dist']=process.argv.slice(2);
assert.match(expected||'',/^[0-9a-f]{40}$/,'Supply the reviewed merge SHA');
const assets=join(dist,'assets');
const names=readdirSync(assets).filter(n=>/^(index|Shell|signature)-.+\.(css|js)$/.test(n));
for(const prefix of ['index','Shell','signature'])for(const ext of ['css','js']){
 assert.ok(names.some(n=>n.startsWith(prefix+'-')&&n.endsWith('.'+ext)),'Missing local '+prefix+' '+ext);
}
async function read(path){
 const r=await fetch('https://academy.ktworldsolutions.com'+path,{redirect:'error',signal:AbortSignal.timeout(15000)});
 assert.equal(r.status,200,path);
 return Buffer.from(await r.arrayBuffer());
}
const identity=async()=>{
 const sha=JSON.parse(await read('/api/health')).release;
 assert.match(sha,/^[0-9a-f]{40}$/);
 if(sha!==expected)throw new VersionMismatch('Expected '+expected+', received '+sha);
};
async function check(){
 await identity();
 const routes=['automation','enrollment','enrollment&tab=prospects','recruiting','catalyst',...growthRoutes.map(x=>'catalyst&topic='+x)].map(x=>'/?surface=enterprise&section='+x);
 routes.push('/?view=students','/?view=school-knowledge','/?view=integrations');
 const timings=[];
 for(const path of routes){
  const start=performance.now(),page=await read(path);
  timings.push(Math.round(performance.now()-start));
  for(const name of names.filter(n=>n.startsWith('index-')))if(!page.includes('/assets/'+name))throw new VersionMismatch('Entry mismatch for '+path);
 }
 for(const name of names)assert.ok((await read('/assets/'+name)).equals(readFileSync(join(assets,name))),'Asset mismatch for '+name);
 const denied=['records','billing','integrations','outreach','staff-learning?policy=test&revision=1'];
 for(const endpoint of denied){
  const r=await fetch('https://academy.ktworldsolutions.com/api/'+endpoint,{redirect:'error',signal:AbortSignal.timeout(15000)});
  await r.body?.cancel();
  assert.equal(r.status,401,endpoint);
 }
 await identity();
 timings.sort((a,b)=>a-b);
 console.log({expected,anonymousDenials:denied.length,publicEntries:routes.length,identicalAssets:names.length,medianEntryFetchMs:timings[Math.floor(timings.length/2)],maxEntryFetchMs:timings.at(-1)});
}
if(process.argv.includes('--stable'))await requireStableRelease(check);
else await check();
