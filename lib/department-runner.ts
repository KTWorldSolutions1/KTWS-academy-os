import {matchesRule} from './department-controls.ts';
import {createHash} from 'node:crypto';
import {assignmentIssue} from './assignment-workflow.ts';

// Only an internal review task is permitted. No mutation of the source.
export async function runDepartmentRules(db:any,day:string){
 const {results}=await db.prepare("SELECT id,kind,payload,revision FROM records WHERE owner='academy-owner' AND kind IN ('campuses','staff','enterprise-work')").all();
 const rows=results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));
 const rules=rows.filter((x:any)=>x.kind==='enterprise-work'&&x.workType==='Workflow rule'&&x.section==='automation');
 if(!rules.length)return 0;
 const existing=new Set((await db.prepare("SELECT id FROM records WHERE owner='academy-owner' AND kind='tasks' AND id LIKE 'flow-%'").all()).results.map((x:any)=>x.id));
 const open=new Set((await db.prepare("SELECT rule_id FROM flow_incidents WHERE owner='academy-owner' AND closed_at IS NULL").all()).results.map((x:any)=>x.rule_id));
 let created=0;
 for(const rule of rules){
  const checked=new Date().toISOString();
  async function close(reason:string){
   if(open.has(rule.id))await db.prepare("UPDATE flow_incidents SET closed_at=?,resolution=? WHERE owner='academy-owner' AND campus=? AND rule_id=? AND closed_at IS NULL AND last_seen<=?").bind(checked,reason,rule.campusId,rule.id,checked).run();
  }
  if(rule.status!=='In review'){await close('Rule disabled');continue}
  if(!rule.due||rule.due>day)continue;
  const assigned=rows.find((x:any)=>x.kind==='staff'&&x.id===rule.assignedTo);
  if(!assigned||!['Campus manager','Regional admin'].includes(assigned.accessRole)||assignmentIssue({...rule,kind:'tasks'},rows)){
   await db.prepare(`INSERT INTO flow_incidents(id,owner,campus,rule_id,rule_revision,issue,first_seen,last_seen)
    VALUES(?,'academy-owner',?,?,?,'Reviewer unavailable',?,?)
    ON CONFLICT(owner,campus,rule_id) WHERE closed_at IS NULL
    DO UPDATE SET last_seen=excluded.last_seen,failed_checks=failed_checks+1,rule_revision=excluded.rule_revision
    WHERE excluded.last_seen>=last_seen`).bind(crypto.randomUUID(),rule.campusId,rule.id,rule.revision,checked,checked).run();
   continue;
  }
  await close('Reviewer validated');
  for(const source of rows.filter((r:any)=>matchesRule(rule,r,day))){
   if(created>=20)return created;
   const id='flow-'+createHash('sha256').update(JSON.stringify([rule.id,source.id,source.revision])).digest('hex').slice(0,48);
   if(existing.has(id))continue;
   const now=new Date().toISOString();
   const payload=JSON.stringify({id,kind:'tasks',status:'Open',name:'Review pending department work',campusId:rule.campusId,assignedTo:assigned.id,owner:'Campus manager',priority:rule.priority,due:day,flowRule:rule.id,flowSource:source.id,createdAt:now});
   const batch=await db.batch([
    db.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) SELECT ?,'academy-owner','tasks',?,1,? WHERE (SELECT count(*) FROM records WHERE owner='academy-owner' AND ((id=? AND revision=?) OR (id=? AND revision=?) OR (id=? AND revision=?)))=3 ON CONFLICT(id) DO NOTHING").bind(id,payload,now,rule.id,rule.revision,source.id,source.revision,assigned.id,assigned.revision),
    db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,revision,actor,snapshot) SELECT ?,'academy-owner',?,'Department rule created review',?,?,1,'academy-scheduler',? WHERE EXISTS(SELECT 1 FROM records WHERE id=? AND payload=?) ON CONFLICT DO NOTHING").bind(crypto.randomUUID(),id,now,JSON.stringify({rule:rule.id}),payload,id,payload)
   ]);
   created+=Number(batch[0].meta?.changes||0);
  }
 }
 return created;
}
