import {studentLifecycle} from './student-lifecycle.ts';
import {stockReport} from './resources.ts';
import {createHash} from 'node:crypto';
import type {RecordData as R} from './training.ts';
export const intelligenceRoles=['Owner','Regional admin','Campus manager'];
export const officialSources=[
 {id:'ncdmv-cdl',name:'NCDMV commercial driver licensing',jurisdiction:'NC',url:'https://www.ncdot.gov/dmv/license-id/driver-licenses/commercial/pages/default.aspx',marker:'commercial'},
 {id:'fmcsa-provider',name:'FMCSA Training Provider Registry requirements',jurisdiction:'Federal',url:'https://tpr.fmcsa.dot.gov/FAQ/Topics/provider-requirements',marker:'training'},
 {id:'nc-school-rules',name:'North Carolina administrative rules — Division of Motor Vehicles',jurisdiction:'NC',url:'https://reports.oah.state.nc.us/ncac/title%2019a%20-%20transportation/chapter%2003%20-%20division%20of%20motor%20vehicles/chapter%2003%20rules.pdf',marker:'%PDF-'}
];
export function localClock(at:Date,timeZone:string){const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(at);const part=(type:string)=>parts.find(p=>p.type===type)!.value;return {day:part('year')+'-'+part('month')+'-'+part('day'),hour:Number(part('hour'))};}
export function defaultIntelligenceSettings(campus:R){return {enabled:/greensboro/i.test(campus.name),timeZone:/greensboro/i.test(campus.name)?'America/New_York':'America/Chicago'};}
export function intelligenceSettingsProblem(value:any){if(!value||typeof value.enabled!=='boolean'||typeof value.timeZone!=='string'||value.timeZone.length>80)return 'Choose enabled status and a time zone.';try{localClock(new Date(),value.timeZone);}catch{return 'Invalid time zone.';}return null;}
export async function retrieveOfficialSource(source:typeof officialSources[number],fetcher:typeof fetch=fetch){
 const response=await fetcher(source.url,{redirect:'error',signal:AbortSignal.timeout(8000),headers:{Accept:'text/html,application/pdf','User-Agent':'AcademyOS-SourceMonitor/3.0'}});
 if(!response.ok)throw Error('HTTP '+response.status);
 if(!response.body)throw Error('Empty response');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2_000_000)throw Error('Source exceeds 2 MB retrieval limit');chunks.push(value);}}catch(e){await reader.cancel();throw e;}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const contentType=response.headers.get('content-type')||'';
 if(!/text\/html|application\/pdf/.test(contentType))throw Error('Unsupported source content');
 let text=new TextDecoder().decode(bytes);
 if(!text.toLowerCase().includes(source.marker.toLowerCase())||/verify you are human|access denied|just a moment/i.test(text.slice(0,2000)))throw Error('Expected official content unavailable');
 if(contentType.includes('html'))text=text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
 return {hash:createHash('sha256').update(contentType.includes('pdf')?bytes:text).digest('hex'),httpStatus:response.status,contentType,bytes:size,lastModified:response.headers.get('last-modified')||null};
}
export async function monitorOfficialSources(db:any,at=new Date(),fetcher:typeof fetch=fetch){
 const bucket=at.toISOString().slice(0,13),checkedAt=at.toISOString();
 for(const source of officialSources){
  const id=source.id+':'+bucket,existing:any=await db.prepare('SELECT * FROM academy_source_checks WHERE id=?').bind(id).first();
  if(existing&&(existing.status==='Retrieved'||existing.attempts>=2||Date.parse(checkedAt)-Date.parse(existing.checked_at)<300000))continue;
  // A lease bounds concurrent schedulers and retries. Public source metadata only.
  const claim=existing?await db.prepare("UPDATE academy_source_checks SET status='Checking',checked_at=?,attempts=attempts+1 WHERE id=? AND attempts=? AND checked_at=? RETURNING id").bind(checkedAt,id,existing.attempts,existing.checked_at).first():await db.prepare("INSERT OR IGNORE INTO academy_source_checks(id,source_id,hour_bucket,status,attempts,checked_at) VALUES(?,?,?,'Checking',1,?) RETURNING id").bind(id,source.id,bucket,checkedAt).first();
  if(!claim)continue;
  try{
   const result=await retrieveOfficialSource(source,fetcher),prior:any=await db.prepare("SELECT content_hash FROM academy_source_checks WHERE source_id=? AND status='Retrieved' AND id<>? ORDER BY checked_at DESC LIMIT 1").bind(source.id,id).first();
   const change=!prior?'Baseline captured':prior.content_hash===result.hash?'No detected content change':'Content changed — verification required';
   await db.prepare("UPDATE academy_source_checks SET status='Retrieved',content_hash=?,change_state=?,http_status=?,content_type=?,last_modified=?,error=NULL WHERE id=?").bind(result.hash,change,result.httpStatus,result.contentType,result.lastModified,id).run();
  }catch(error:any){const reason=/^HTTP \d{3}$|^Empty response$|^Source exceeds|^Unsupported source|^Expected official/.test(error?.message||'')?error.message:'Source retrieval failed or timed out';await db.prepare("UPDATE academy_source_checks SET status='Failed',error=?,change_state='Monitoring incomplete' WHERE id=?").bind(reason,id).run();}
 }
 return latestSourceChecks(db);
}
export async function latestSourceChecks(db:any){const list=[];for(const source of officialSources){const check:any=await db.prepare('SELECT status,checked_at,change_state,http_status,error,last_modified FROM academy_source_checks WHERE source_id=? ORDER BY checked_at DESC LIMIT 1').bind(source.id).first();list.push({...source,...(check||{status:'Not checked'}),publicationDate:null,effectiveDate:null,verificationStatus:'Source retrieval only; regulatory interpretation not verified'});}return list;}
const labs=[
 {title:'Inspection explanation relay',objective:'Explain inspection observations clearly using a parked, secured vehicle or diagram.',materials:'Existing inspection diagram and checklist; pen.',setup:'Instructor confirms the area is clear. Use a diagram if equipment is unavailable.',directions:'Each student describes one inspection point, why it matters, and when to report a concern. Instructor corrects misconceptions.',rotation:'Pairs alternate speaker and checklist observer; instructor supervises.',rubric:'0: cannot explain; 1: explains with prompts; 2: explains accurately without prompts. This is practice evidence, not a proficiency certification.',adaptation:'Provide a labeled diagram, one item at a time, and a teach-back opportunity.'},
 {title:'Trip-planning tabletop',objective:'Explain a route-planning decision and identify information that still needs verification.',materials:'Existing map or printed route, pencil and route checklist.',setup:'Select a fictional route in the classroom; no vehicle operation.',directions:'Students identify clearance, route restrictions, breaks and weather checks that must be verified before departure.',rotation:'Groups of three rotate planner, checker and presenter.',rubric:'0: misses key checks; 1: identifies checks with prompts; 2: identifies checks and explains how to verify them.',adaptation:'Use a shorter route with large-print instructions and a worked example.'},
 {title:'Instructional-log accuracy clinic',objective:'Distinguish actual driving, observation, instruction and breaks in a fictional training day.',materials:'Blank instructional log and a fictional schedule.',setup:'Instructor prepares a fictional timeline with explicit non-overlapping times.',directions:'Students classify each activity; compare totals and explain why riding along is not actual driving.',rotation:'Individual attempt, paired review, then instructor feedback.',rubric:'0: double counts or mislabels; 1: correct with help; 2: correct categories and total without prompts.',adaptation:'Use colored activity cards and calculate one interval at a time.'}
];
export function buildCampusBriefing(campus:R,records:R[],checks:any[],day:string,timeZone:string,at=new Date().toISOString()){
 const scoped=records.filter(r=>r.campusId===campus.id),students=scoped.filter(r=>r.kind==='students'),fleet=scoped.filter(r=>r.kind==='fleet'),tasks=scoped.filter(r=>r.kind==='tasks'&&!['Complete','Cancelled'].includes(r.status));
 const stock=stockReport(scoped,campus.id,'','');
 const low=stock.filter(x=>x.low);
 const inventory={codes:stock.length,low:low.length,awaitingOrder:low.filter(x=>!x.pending).length,loanedCodes:stock.filter(x=>x.out>0).length};
 const metrics={inventory,activeStudents:students.filter(s=>{const life=studentLifecycle(s,scoped);return !life.graduated&&!life.paused}).length,vehiclesMarkedReady:fleet.filter(v=>v.status==='Ready').length,vehiclesNotMarkedReady:fleet.filter(v=>v.status!=='Ready').length,openTasks:tasks.length,overdueTasks:tasks.filter(t=>t.due&&t.due<day).length,leads:scoped.filter(r=>r.kind==='leads'&&!['Enrolled','Closed'].includes(r.status)).length,partners:scoped.filter(r=>r.kind==='partners').length};
 const priorities:string[]=[];if(metrics.vehiclesNotMarkedReady)priorities.push('Review unavailable vehicles and documented clearance before assigning training. Evidence: approved inspection or repair record.');if(metrics.overdueTasks)priorities.push('Review overdue assignments and document an outcome or revised deadline during approved staff shifts.');if(students.length)priorities.push('Review remaining student training evidence and upcoming appointments; do not substitute observation for actual driving.');
 const localSources=checks.filter(s=>s.jurisdiction==='Federal'||/greensboro|\bNC\b/i.test(campus.name+' '+campus.state)),lab=labs[Math.floor(Date.parse(day+'T12:00:00Z')/86400000)%labs.length];
 return {id:'briefing:'+campus.id+':'+day,kind:'campus-briefings',name:'Campus Intelligence — '+day,status:'Generated',campusId:campus.id,day,timeZone,generatedAt:at,metrics,sources:localSources,priorities:priorities.slice(0,3),sections:[
 {title:'Regulatory Compliance',items:['Source checks below report retrieval and content changes only. A content change is not proof of a new regulation. Publication/effective dates remain unknown until reviewed.','Coverage is limited to the listed sources. WIOA/ETPL, NCWorks, examiner and school-approval-specific monitoring remain pending. No automatically verified urgent regulatory alerts are enabled.']},
 {title:'Enrollment Intelligence',items:[metrics.leads+' open lead records; '+metrics.partners+' saved partner records.','No newly verified external opportunities or contact information in this rules-based edition. Review current CRM follow-ups; verify eligibility, funding and deadlines before outreach.']},
 {title:'Campus Growth and Management',items:[metrics.activeStudents+' students in active saved statuses; '+metrics.openTasks+' open tasks; '+metrics.overdueTasks+' tasks with past due dates.',metrics.vehiclesMarkedReady+' vehicles marked Ready; '+metrics.vehiclesNotMarkedReady+' not marked Ready. Status is not an independent safety clearance.',inventory.codes?inventory.low+' of '+inventory.codes+' campus stock codes at or below reorder point. '+inventory.awaitingOrder+' without an open order. '+inventory.loanedCodes+' codes with outstanding checkouts. Review the campus inventory before purchasing.':'No inventory records available for this campus.', 'Verified training capacity, revenue and retention analysis require additional source evidence. Missing values are not zero.']},
 {title:'Creative Training Lab',items:[lab.title,lab.objective,'Materials: '+lab.materials,'Setup: '+lab.setup,'Instructor directions: '+lab.directions,'Rotation: '+lab.rotation,'Duration: 20–30 minutes. Estimated additional cost: $0 using existing materials.','Assessment: '+lab.rubric,'Adaptations: '+lab.adaptation,'Safety: instructor supervision; stationary classroom/secured equipment only. No vehicle movement. Supplemental exercise; no automatic instructional or driving credit.']},
 {title:'Innovation Spotlight',items:['Pilot a visible next-training-turn board using the existing schedule.','Benefit: clearer expectations and fewer missed turns. Setup: manager reviews appointments and available equipment before posting a privacy-safe board. Estimated cost: $0 with existing tools.','Risk: stale assignments or exposed student details. Use authorized access and refresh after changes. Measure missed turns and student questions before/after a one-week pilot; do not invent baseline results.']},
 {title:'Daily Execution Plan',items:priorities.length?priorities.slice(0,3).map((p,i)=>'Priority '+(i+1)+': '+p+' Owner: campus management review. Deadline: next approved work shift. Assign a named employee only after checking availability.'):['No primary priorities generated from available records. Review campus records and source failures.']}
 ]};
}
export async function generateCampusBriefing(db:any,campus:R,timeZone:string,at=new Date(),manual=false,actor='academy-intelligence'){
 const day=localClock(at,timeZone).day,id='briefing:'+campus.id+':'+day,prior:any=await db.prepare("SELECT payload,revision,updated FROM records WHERE owner='academy-owner' AND id=? AND kind='campus-briefings'").bind(id).first();
 if(prior&&!manual)return {id,created:false};if(prior&&Date.parse(at.toISOString())-Date.parse(prior.updated)<60000)return {id,created:false};
 const raw:any=await db.prepare("SELECT id,kind,payload FROM records WHERE owner='academy-owner' AND (kind IN ('students','fleet','tasks','leads','partners') OR (kind='enterprise-work' AND json_extract(payload,'$.workType') IN ('Inventory item','Purchase order'))) AND json_extract(payload,'$.campusId')=?").bind(campus.id).all(),records=raw.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,kind:r.kind}));
 const payload=buildCampusBriefing(campus,records,await latestSourceChecks(db),day,timeZone,at.toISOString()),revision=Number(prior?.revision||0)+1;snapshotGuard(prior);
 const snapshot=JSON.stringify({...payload,revision,generationId:crypto.randomUUID()});const results=await db.batch([
 db.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner','campus-briefings',?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated=excluded.updated WHERE records.owner='academy-owner' AND records.kind='campus-briefings' AND records.revision=?").bind(id,snapshot,revision,at.toISOString(),Number(prior?.revision||0)),
 db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,revision,actor,snapshot) SELECT ?,'academy-owner',?,'Campus intelligence generated',?,?,?,?,? WHERE EXISTS(SELECT 1 FROM records WHERE id=? AND owner='academy-owner' AND revision=? AND payload=?)").bind(crypto.randomUUID(),id,at.toISOString(),JSON.stringify({kind:'campus-briefings',campusId:campus.id}),revision,actor,snapshot,id,revision,snapshot)
 ]);return {id,created:!prior&&results[0]?.meta?.changes===1};
}
function snapshotGuard(prior:any){if(prior&&(!Number.isInteger(prior.revision)||prior.revision<1))throw Error('Invalid briefing revision');}
export async function runCampusIntelligence(db:any,at=new Date(),fetcher:typeof fetch=fetch){
 await monitorOfficialSources(db,at,fetcher);
 const rows:any=await db.prepare("SELECT id,payload FROM records WHERE owner='academy-owner' AND kind='campuses' AND json_extract(payload,'$.status')='Active'").all();let generated=0,failed=0;
 for(const row of rows.results){try{const campus={...JSON.parse(row.payload),id:row.id},saved:any=await db.prepare('SELECT enabled,time_zone FROM academy_intelligence_settings WHERE campus_id=?').bind(campus.id).first(),settings=saved?{enabled:!!saved.enabled,timeZone:saved.time_zone}:defaultIntelligenceSettings(campus);if(!settings.enabled||localClock(at,settings.timeZone).hour<6)continue;const result=await generateCampusBriefing(db,campus,settings.timeZone,at);if(result.created)generated++;}catch{failed++;}}
 return {generated,failed};
}
