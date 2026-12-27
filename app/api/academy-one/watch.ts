import {verifiedEntries} from '../../../lib/verified-time.ts';
import {reportFriday} from '../../../lib/campus-workflows.ts';
import {accountTime,activityIssue,concerns,driving} from '../../../lib/accountability.ts';
import {campusZone,localTime,oneManagers,oneReviewers} from '../../../lib/academy-one.ts';
import {dispatchRecordProblem,sameDayVehicleCheck} from '../../../lib/training-dispatch.ts';
import {activeSessions} from '../../../lib/training.ts';
const reply=(x:any,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(error:string,status=409)=>reply({error},status);
const parse=(r:any)=>({...r,events:JSON.parse(r.events)});
export async function watch(ctx:any,b:any,rows:any[]){
 const {db,campus,student,access}=ctx,c=campus.id,role=access?.role,manager=oneManagers.includes(role),employee=access?.employeeId;
 if(!student&&!oneReviewers.includes(role))return fail('Training access required.',403);
 const actor=student?student.id:access.user.userId,now=new Date().toISOString(),zone=campusZone(campus),clock=localTime(now,zone);
 const op=b.op,day=clock.date;
 const config=await db.prepare('SELECT * FROM training_pilot WHERE campus=?').bind(c).first();
 const enabled=config?!!config.enabled:/\bGreensboro\b/i.test(campus.name);
 if(op==='pilot'&&role==='Owner'&&typeof b.enabled==='boolean'){
  if(!b.enabled&&await db.prepare("SELECT id FROM training_watch WHERE campus=? AND state NOT IN ('Verified','Excluded')").bind(c).first())return fail('Finish and verify all sessions first.');
  const entry=JSON.stringify({actor,at:now,enabled:b.enabled});
  await db.prepare("INSERT INTO training_pilot VALUES(?,?,json_array(json(?))) ON CONFLICT(campus) DO UPDATE SET enabled=excluded.enabled,history=json_insert(history,'$[#]',json(?))").bind(c,+b.enabled,entry,entry).run();
  return reply({saved:true});
 }
 if(!enabled&&!['list','respond','case','export','exclude','week','propose','approveCorrection','rejectCorrection'].includes(op))return fail('Pilot inactive.',403);
 const text=(s:any)=>typeof s==='string'?s.trim():'';
 const note=text(b.note);
 if(note.length>1000)return fail('Use up to 1,000 characters.');
 const list=async(q:string,...args:any[])=>(await db.prepare(q).bind(c,...args).all()).results.map(parse);
 const name=(id:string)=>rows.find(r=>r.id===id)?.name||id;
 const assigned=rows.filter(r=>r.kind==='training-assignments'&&r.campusId===c&&r.date===day&&r.status==='Confirmed'&&(manager||r.employeeId===employee));
 if(op==='week'&&manager){
  const friday=text(b.friday);
  if(!friday||reportFriday(friday)!==friday)return fail('Choose a Friday.');
  const date=new Date(friday+'T12:00Z');date.setUTCDate(date.getUTCDate()-6);
  const from=date.toISOString().slice(0,10);
  const sessions=await list('SELECT * FROM training_watch WHERE campus=? AND day BETWEEN ? AND ?',from,friday);
  const signed=sessions.filter((r:any)=>r.state==='Verified').map((r:any)=>({...r,time:accountTime(r.events,now)}));
  const lessons=rows.filter(x=>x.kind==='training-assignments'&&x.campusId===c&&['Confirmed','Completed'].includes(x.status)&&reportFriday(x.date)===friday);
  const summarize=(items:any[])=>{
   const sum=(key:string)=>items.reduce((n,x)=>n+x.time[key],0);
   return {driving:sum('driving'),range:sum('range'),road:sum('road'),waiting:sum('waiting'),observation:sum('observation'),other:sum('other'),interruptions:sum('breaks')+sum('paused')};
  };
  const group=(key:string,assignment:string)=>{
   const ids=[...new Set([...lessons.map(r=>r[assignment]),...signed.map((x:any)=>x[key])].filter(Boolean))];
   return ids.map(id=>{
    const subset=signed.filter((x:any)=>x[key]===id);
    const blocks=lessons.filter(x=>x[assignment]===id);
    return {name:name(id),id,blocks:blocks.length,sessions:subset.length,...summarize(subset)};
   }).sort((a,b)=>a.driving-b.driving);
  };
  return reply({from,friday,blocks:lessons.length,verified:signed.length,pending:sessions.filter((x:any)=>x.state==='Completed').length,...summarize(signed),students:group('student','studentId'),vehicles:group('unit','unitId'),instructors:group('employee','employeeId')});
 }
 if(op==='export'&&manager){
  const selected=await list("SELECT * FROM training_watch WHERE campus=? AND state='Verified' AND (?='' OR day=?) AND (?='' OR student=?) ORDER BY id",text(b.date),text(b.date),text(b.student),text(b.student));
  if(!selected.length)return fail('No verified records match.');
  const manifest=selected.map((x:any)=>[x.id,x.revision]);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(manifest))))).map(v=>v.toString(16).padStart(2,'0')).join('');
  const id=crypto.randomUUID();
  await db.prepare('INSERT INTO audit(id,owner,record_id,action,at,payload,actor) VALUES(?,?,?,?,?,?,?)').bind(id,'academy-owner',c,'Verified instructional export prepared',now,JSON.stringify({count:selected.length,digest,day:text(b.date),student:text(b.student),delivery:'Manual reconciliation required'}),actor).run();
  return reply({id,rows:selected.map((x:any)=>({id:x.id,student:x.student,day:x.day,unit:x.unit,lesson:x.lesson,employee:x.employee,revision:x.revision,verified:x.events.find((e:any)=>e.op==='verify').at,time:accountTime(x.events,now)}))});
 }
 if(op==='list'){
  const sessions=await list('SELECT * FROM training_watch WHERE campus=?'+(student?" AND student=? AND state='Verified'":manager?'':' AND employee=?')+' ORDER BY day DESC,rowid DESC',...(student?[student.id]:manager?[]:[employee]));
  const cases=manager||student?await list('SELECT * FROM training_reviews WHERE campus=?'+(student?' AND student=?':'')+' ORDER BY rowid DESC',...(student?[student.id]:[])):[];
  if(student)for(const r of cases)r.events=r.events.filter((e:any)=>e.public).map(({at,note,state}:any)=>({at,note,state}));
  return reply({enabled,manager,owner:role==='Owner',employee,day,now,zone,cases,
   lessons:assigned.map(r=>({id:r.id,student:r.studentId,studentName:name(r.studentId),instructor:name(r.employeeId),equipment:r.unitId?name(r.unitId):"",phase:r.phase,employee:r.employeeId,label:[r.start,r.end,name(r.studentId),r.phase,name(r.unitId),name(r.employeeId)].join(' · ')})),
   sessions:sessions.map((r:any)=>{
    const s=student||rows.find(x=>x.kind==='students'&&x.id===r.student);
    if(student)r.events=r.events.map(({actor,...e}:any)=>e);
    let transfer:any={};
    if(!student&&s&&r.state==='Verified'&&r.employee===employee){
     if(s.sessions?.some((x:any)=>x.watchId===r.id))transfer={posted:true};
     else try{transfer={preview:verifiedEntries({...r,events:JSON.stringify(r.events)},s,zone).map(x=>({start:x.start,end:x.end,hours:x.hours,mode:x.mode,skill:x.skill}))}}catch(e:any){transfer={hold:e.message}}
    }
    return {...r,...transfer,name:s?.name||r.student,attendance:[...new Set((s?activeSessions(s):[]).filter((a:any)=>a.date===r.day).map((a:any)=>a.attendance))].join(', ')||'No attendance entry',time:accountTime(r.events,now)};
   })});
 }
 const updated=(r:any)=>r.meta.changes?reply({saved:true}):fail('Record changed. Refresh before retrying.');
 if(op==='case'&&manager){
  const r=await db.prepare('SELECT * FROM training_reviews WHERE campus=? AND id=?').bind(c,b.id).first();
  if(!r||r.revision!==b.revision||!note||r.state==='Resolved'||!['Investigating','Escalated','Corrective action','Resolved','Student update'].includes(b.state))return fail('Check case, status and notes.');
  const visible=['Resolved','Student update'].includes(b.state);
  const events=[...parse(r).events,{at:now,actor,note,state:b.state,public:visible}];
  return updated(await db.prepare('UPDATE training_reviews SET events=?,state=?,revision=revision+1 WHERE campus=? AND id=? AND revision=?').bind(JSON.stringify(events),b.state==='Student update'?r.state:b.state,c,r.id,r.revision).run());
 }
 if(student){
  if(op!=='respond'||![...concerns,'Acknowledged'].includes(b.category)||(!note&&b.category!=='Acknowledged'))return fail('Please describe your concern.',403);
  let version='';
  if(b.id||['Acknowledged','Correction','Disputed duration'].includes(b.category)){
   const record=await db.prepare("SELECT * FROM training_watch WHERE campus=? AND student=? AND id=? AND state='Verified'").bind(c,student.id,b.id||'').first();
   if(!record)return fail('Select your verified record.',403);
   version=parse(record).events.filter((e:any)=>e.op==='approveCorrection').at(-1)?.at||'';
   if(b.category==='Acknowledged'&&record.revision!==b.revision)return fail('Review the latest statement first.');
  }
  const ack=b.category==='Acknowledged';
  const events=[{actor,at:now,note:ack?'Receipt acknowledged':note,state:ack?'Acknowledged':'Submitted',public:true}];
  await db.prepare('INSERT OR IGNORE INTO training_reviews VALUES(?,?,?,?,?,?,?,1)').bind(ack?'ack-'+b.id+version:crypto.randomUUID(),c,student.id,b.id||'',b.category,events[0].state,JSON.stringify(events)).run();
  return reply({saved:true});
 }
 const start=op==='start';
 const old=start?null:await db.prepare('SELECT * FROM training_watch WHERE campus=? AND id=?').bind(c,b.id||'').first();
 if(!start&&(!old||old.revision!==b.revision))return fail('Refresh the session.');
 if(['propose','approveCorrection','rejectCorrection'].includes(op)){
  if(old&&rows.find(s=>s.kind==='students'&&s.id===old.student)?.sessions?.some((x:any)=>x.watchId===old.id))return fail('Already posted. Use Attendance corrections with a reason.');
  if(!old||old.state!=='Verified'||!note)return fail('Select a signed record and give the reason and evidence.');
  const events=parse(old).events,last=events.at(-1);
  if(events.length>=450)return fail('Archive review required.');
  if(op==='propose'){
   if(!employee||employee!==old.employee)return fail('Only the supervising instructor may propose changes.',403);
   if(last.op==='propose')return fail('A manager must decide the earlier proposal first.');
   const index=b.index,segment=events[index];
   if(!Number.isInteger(index)||segment?.state!=='Running')return fail('Select the recorded activity interval.');
   const duration=b.seconds*1000;
   const original=Date.parse(events[index+1].at)-Date.parse(segment.at);
   if(!Number.isInteger(b.seconds)||duration<0||duration>original)return fail('Corrected seconds must be within the observed interval.');
   events.push({at:now,actor,op,state:'Proposed',index,duration,note});
  }else{
   if(!manager||employee===old.employee||actor===last.actor)return fail('Independent management review required.',403);
   if(last.op!=='propose')return fail('No pending correction.');
   events.push({at:now,actor,op,state:op==='approveCorrection'?'Approved':'Rejected',index:last.index,duration:last.duration,note});
  }
  return updated(await db.prepare("UPDATE training_watch SET events=?,revision=revision+1 WHERE campus=? AND id=? AND revision=? AND state='Verified'").bind(JSON.stringify(events),c,old.id,old.revision).run());
 }
 if(op==='exclude'&&manager&&old&&['Completed','Running','Paused'].includes(old.state)&&note){
  const events=[...parse(old).events,{at:now,actor,op,note,state:'Excluded'}];
  return updated(await db.prepare("UPDATE training_watch SET state='Excluded',events=?,revision=revision+1 WHERE campus=? AND id=? AND revision=?").bind(JSON.stringify(events),c,old.id,old.revision).run());
 }
 if(!employee||old&&old.employee!==employee)return fail('Only the assigned instructor can record this block.',403);
 const prev=old?parse(old).events:[],last=prev.at(-1);
 const transitions:Record<string,Record<string,string>>={New:{start:'Running'},Running:{pause:'Paused',switch:'Running',finish:'Completed'},Paused:{resume:'Running',finish:'Completed'},Completed:{verify:'Verified'}};
 const state=transitions[old?.state||'New']?.[op];
 if(typeof state!=='string'||prev.length>=250&&state==='Running'||JSON.stringify(prev).length>70000&&state==='Running')return fail('Invalid transition. Refresh or finish the session.');
 const lesson=assigned.find(r=>r.id===(old?.lesson||b.lesson)&&r.employeeId===employee);
 const activity=start||op==='switch'?b.activity:last.activity;
 if(state==='Running'){
  if(!lesson||clock.time<lesson.start||clock.time>=lesson.end||old&&(lesson.studentId!==old.student||(lesson.unitId||'')!==old.unit||lesson.phase!==last.phase))return fail('Use a current confirmed assignment. Finish before changing equipment or block.');
  const s=rows.find(x=>x.id===lesson.studentId&&x.kind==='students');
  if(!s||s.startDate>day||s.status==='Enrollment pending')return fail('Review enrollment before starting.');
  const issue=dispatchRecordProblem(lesson,rows,role,day)?.error||activityIssue(activity,lesson.phase,lesson.unitId);
  if(issue)return fail(issue);
  if(driving.includes(activity)&&!sameDayVehicleCheck(lesson,rows))return fail('A passed vehicle check is required today.');
  if(activity.startsWith('Supplemental')&&(lesson.supplemental!==true||!note||b.authorized!==true))return fail('Confirm authorized supplemental assignment and document the location and permission.');
  if(activity==='Other documented activity'&&!note)return fail('Describe the activity.');
 }
 if(op==='verify'&&prev.some((e:any,i:number)=>{
  if(e.state!=='Running')return false;
  const until=localTime(prev[i+1].at,zone);
  return until.date!==old.day||until.time>e.end;
 }))return fail('Timer ran beyond the confirmed block. Ask management to exclude this record and reconcile the original evidence.');
 if(op==='verify'&&(b.confirm!==true||!note))return fail('Attest to the record and provide progress and next steps.');
 if(op==='finish'&&!note)return fail('Record skills practiced and assessment or interruption details.');
 const block=start?{phase:lesson.phase,start:lesson.start,end:lesson.end,instructor:name(employee),vehicle:lesson.unitId?name(lesson.unitId):''}:prev[0];
 const events=[...prev,{phase:block.phase,start:block.start,end:block.end,instructor:block.instructor,vehicle:block.vehicle,at:now,actor,op,state,activity,note,authorized:activity.startsWith('Supplemental')&&state==='Running'}];
 const payload=JSON.stringify(events);
 try{
  if(start)return updated(await db.prepare('INSERT INTO training_watch VALUES(?,?,?,?,?,?,?,?,?,?,1)').bind(crypto.randomUUID(),c,lesson.studentId,employee,lesson.id,day,lesson.unitId||'',state,+driving.includes(activity),payload).run());
  return updated(await db.prepare('UPDATE training_watch SET state=?,driving=?,events=?,revision=revision+1 WHERE campus=? AND id=? AND revision=?').bind(state,+driving.includes(activity),payload,c,old.id,old.revision).run());
 }catch(e){if(/unique constraint|active training conflict/i.test(String(e)))return fail('Student, instructor or vehicle already in use. Refresh the block.');throw e;}
}
