import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {articles,paths,helpIntent,findArticles,revisions,instructions} from '../lib/live-guide.ts';
import {registry,destinations} from '../lib/one-registry.ts';
import {availableSchoolSections} from '../lib/simple-navigation.ts';
import {enterpriseSections,enterpriseRecordAllowed} from '../lib/academy-enterprise.ts';
const roles=['Owner','Regional admin','Campus manager','Admin assistant','Enrollment specialist','Instructor','Front desk'];
const inventory={},seen=new Set();
for(const role of roles){
 const pages=articles(role),ids=pages.map(a=>a.id);
 assert.equal(ids.length,new Set(ids).size);
 const targets=new Set(destinations(role).map(d=>d.id));
 for(const p of pages){
  seen.add(p.id);
  assert.ok(p.steps?.length===4&&p.steps.every(x=>x.length>10)&&p.path,'Missing procedure '+role+' '+p.id);
  if(['command','one','teach','board'].includes(p.id))continue;
  assert.ok(targets.has(p.id.startsWith('dept.')?'section:'+p.id.slice(5):'view:'+p.id),role+' invalid link '+p.id);
  for(const workType of p.actions)assert.ok(enterpriseRecordAllowed(role,{section:p.id.slice(5),workType}));
 }
 for(const p of availableSchoolSections(role).flatMap(s=>s.pages))assert.ok(ids.includes(p.id));
 for(const d of enterpriseSections)assert.equal(ids.includes('dept.'+d.id),d.roles.includes(role));
 inventory[role]=ids;
}
for(const path of paths)for(const id of path.ids)assert.ok(seen.has(id),path.name+' '+id);
for(const id of Object.keys(instructions))assert.ok(seen.has(id),'Retired link '+id);
for(const [question,answer] of Object.entries({'How do I enroll a student?':'dept.enrollment','How do I record training hours?':'courses','How do I graduate a student?':'students','How do I prepare a WIOA invoice?':'funding-invoices','How do I generate my weekly report?':'weekly-staff-reports','What does this page do?':'calendar'}))assert.equal(helpIntent(question,'calendar'),answer);
assert.ok(!findArticles(articles('Instructor'),'payroll').some(x=>x.id==='payroll-report'));
const commands=readFileSync('app/signature/OneCommand.tsx','utf8');
for(const d of registry){
 assert.ok(commands.includes(d.id+':')||commands.includes("'"+d.id+"':"),'Missing example for '+d.id);
 assert.ok(d.approval&&d.label&&d.roles.length);
}
const files=['app','lib'].flatMap(root=>readdirSync(root,{recursive:true}).map(p=>root+'/'+p)).filter(p=>/\.(tsx?|css)$/.test(p)).sort();
const hashes=Object.fromEntries(files.map(p=>[p,createHash('sha256').update(readFileSync(p,'utf8').replaceAll('\r\n','\n')).digest('hex').slice(0,16)]));
const file='docs/live-guide-review.json';
const snapshot=JSON.stringify({revision:revisions.at(-1),inventory,commands:registry.map(d=>d.id),hashes},null,2)+'\n';
if(process.argv.includes('--reviewed'))writeFileSync(file,snapshot);
else if(!existsSync(file)||readFileSync(file,'utf8')!==snapshot){
 const before=existsSync(file)?JSON.parse(readFileSync(file,'utf8')).hashes:{};
 const changed=[...new Set([...Object.keys(before),...files])].filter(p=>before[p]!==hashes[p]);
 throw Error('Review guide procedures affected by '+changed.join(', ')+'. Review role and action coverage, record procedure changes in revisions, then run node scripts/guide-check.mjs --reviewed.');
}
console.log('PASS live guide',seen.size,'staff routes,',paths.length,'staff paths, student guide and',registry.length,'actions');
