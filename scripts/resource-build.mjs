import fs from 'node:fs';
import {gzipSync} from 'node:zlib';

import {resources} from '../lib/resource-policy.ts';
const root='docs/resources/',files={};
const read=f=>fs.readFileSync(f,'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=s=>escape(s).replace(/\[([^\]]+)\]\((https:\/\/academy\.ktworldsolutions\.com\/[^)]*)\)/g,'<a href="$2">$1</a>');
const rows=s=>s.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{
 if(x.startsWith('|'))return x.includes('---')?'':'<p>'+text(x.slice(1,-1).replaceAll('|',' · '))+'</p>';
 const tag=x.startsWith('# ')?'h1':x.startsWith('##')?'h2':'p';
 return '<'+tag+'>'+text(x.replace(/^#+ /,'').replace(/^- /,'• '))+'</'+tag+'>';
}).join('');
const html=(id,md,image)=>'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(resources[id])+'</title><style>@page{size:letter;margin:0.55in}body{margin:auto;padding:20px;max-width:740px;font:16px/1.5 Arial;color:#112943;overflow-wrap:anywhere}header{border-bottom:2px solid #007185;color:#006073;padding:10px 0;font-weight:bold}h1{font-size:1.7em}h2{font-size:1.2em;break-after:avoid}p{break-inside:avoid}a{color:#00568c}img{display:block;max-width:100%;max-height:410px;margin:auto}figure{break-inside:avoid}figcaption{text-align:center;font-size:.85em}@media print{body{padding:0;font-size:10pt;line-height:1.35}p{margin:6pt 0}nav{display:none}}</style><header>LONE STAR TRUCK DRIVING ACADEMY · ACADEMY OS</header><nav><a href="/?guide=resources">Return to resources</a></nav>'+rows(md)+(image?'<figure><img alt="Guide walkthrough using fictional records" src="data:image/png;base64,'+fs.readFileSync(image).toString('base64')+'"><figcaption>Training example · Your role determines which tasks appear.</figcaption></figure>':'')+'</html>';
const render=process.argv.includes('--render');
const browser=render?await (await import('playwright')).chromium.launch({executablePath:process.env.ACADEMY_BROWSER_EXECUTABLE}):null;
try{
 for(const id of Object.keys(resources)){
  if(['machine','package','announcement','manual'].includes(id))continue;
  const quick=fs.existsSync('docs/quick-start/'+id+'.md');
  const source=quick?'docs/quick-start/'+id+'.md':id==='inventory'?'ACADEMY_OS_MASTER_CAPABILITY_INVENTORY.md':id==='handoff'?'ACADEMY_OS_OPERATIONAL_HANDOFF.md':root+id+'.md';
  let md=read(source);
  if(id==='handoff')md=md.split('## Maintenance')[0]+md.slice(md.lastIndexOf('# Campus managers'));
  md=md.replace(/\[([^\]]+)\]\((?!https:)[^)]*\)/g,'$1').replace(/See tests\/.*?workflow\./g,'Check saved results before continuing.').replace(/See TITAN.md.*?only\./g,'');
  if(id==='finance')md=md.replace('## Daily','## Daily\n\nUse the tools your role permits. Administrative assistants should refer Funding Approvals to a manager. Enrollment specialists should refer Funding Invoices to administration.');
  if(quick)md+='\n\n## Need assistance?\nOpen [the guide](https://academy.ktworldsolutions.com/?guide=resources). '+(id==='student'?'Ask the school office about discrepancies.':'Check your role before following a link. For unavailable actions contact your manager. Never share a login.');

  if(/sandbox:|localhost|\/private\/tmp|\/Users\//i.test(md))throw Error(id);
  const image=(quick||id==='getting-started')&&fs.existsSync(root+id+'.png')?root+id+'.png':undefined;
  const page=html(id,md,image);
  files[id+'.html']=Buffer.from(html(id,md).replace('</nav>',' · <a href="/api/resources/'+id+'.pdf">Download printable PDF'+(image?' with screenshot':'')+'</a></nav>'));
  if(render){
   const tab=await browser.newPage();await tab.route('**/*',r=>r.abort());await tab.setContent(page);
   await tab.pdf({path:root+id+'.pdf',preferCSSPageSize:true,printBackground:true});
   await tab.close();
  }
  files[id+'.pdf']=fs.readFileSync(root+id+'.pdf');
 }
}finally{await browser?.close()}
files['announcement.txt']=fs.readFileSync(root+'announcement.txt');
files['machine.json']=fs.readFileSync('docs/capabilities.json');
files['manual.pdf']=fs.readFileSync('docs/Master-User-Manual.pdf');
const packed=Object.fromEntries(Object.entries(files).map(([key,b])=>[key,gzipSync(b).toString('base64')]));
fs.writeFileSync('.resource-bundle.json',JSON.stringify({files:packed}));
