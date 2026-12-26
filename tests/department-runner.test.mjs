import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runDepartmentRules} from '../lib/department-runner.ts';
const dir=mkdtempSync(join(tmpdir(),'fictional-flow-'));
process.env.ACADEMY_DATA_DIR=dir;
try{
 const {database,sql}=await import('../lib/storage.ts');
 const insert=sql.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,1,'2026-01-01')");
 const rule={id:'w',kind:'enterprise-work',campusId:'c',section:'automation',workType:'Workflow rule',trigger:'Quality review',condition:'Overdue',priority:'High',due:'2026-01-01',assignedTo:'m',status:'In review'};
 const source={id:'q',kind:'enterprise-work',campusId:'c',section:'automation',workType:'Quality review',status:'Open',due:'2026-01-02',details:'Confidential fixture'};
 for(const row of [rule,source,{...source,id:'other',campusId:'b'},{id:'c',kind:'campuses',status:'Active'},{id:'m',kind:'staff',campusIds:['c'],status:'Active',accessRole:'Campus manager'}])insert.run(row.id,row.kind,JSON.stringify(row));
 const run=day=>runDepartmentRules(database(),day);
 assert.equal(await run('2026-01-01'),0);
 assert.equal(await run('2026-01-03'),1);
 assert.equal(await run('2026-01-03'),0);
 assert.equal(await run('2026-01-04'),0);
 const tasks=sql.prepare("SELECT payload FROM records WHERE kind='tasks'").all();
 assert.equal(tasks.length,1);
 assert.ok(!tasks[0].payload.includes('Confidential fixture'));
 assert.equal(JSON.parse(tasks[0].payload).assignedTo,'m');
 assert.equal(sql.prepare("SELECT count(*) n FROM audit WHERE actor='academy-scheduler'").get().n,1);
 sql.close();
 console.log('PASS department scheduler with synthetic scoped records, audit and safe retries');
}finally{rmSync(dir,{recursive:true,force:true})}
