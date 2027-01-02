import {paperTrainingKind,paperTrainingProblem,paperTrainingRecord} from '../../../lib/paper-training';
import {dutyRestKind,dutyRestChange} from '../../../lib/duty-grid';
import {dutyKind,dutyChange} from '../../../lib/student-duty-log';
import {classroomImportIssue,classroomSource,classroomWatchIssue} from '../../../lib/polischool-bridge';
import {verifiedEntries} from '../../../lib/verified-time';
import {campusZone as watchZone} from '../../../lib/academy-one';
import {decide,authority,decisionFor} from '../../../lib/management';
import {historicalEntry,historicalSplitCorrection,checkedInDailyActivities,intervalIssues,historicalDraftKind,historicalDraftInput,historicalDraftProblem} from '../../../lib/historical-allocation';
import {historicalCeilingIssue} from '../../../lib/polischool-audit';
import {attendanceChangeProblem} from '../../../lib/attendance';
import {trainingWriter} from '../../../lib/roles';
import {campusTimeZone} from '../../../lib/communication-policy';
import {formIssue,formData} from '../../../lib/process-form';
import {attributionIssue} from '../../../lib/catalyst';
import {inventoryFields} from '../../../lib/resources';
import {permittedWork,enterpriseSectionAllowed,workProblem,enrollmentProblem,enrollmentGate,matchesIdentity,enterpriseAdmissions,enterpriseManagers,enrollmentDocumentCategories} from '../../../lib/academy-enterprise';
import {latestEvidence} from '../../../lib/student-documents';
import {classAPolicy,contactKind,programContactProblem,studentPlanningTargets} from '../../../lib/campus-training-policy';
import {outreachKinds} from '../../../lib/outreach';
import {attendanceAuditKind,attendanceAuditProblem} from '../../../lib/polischool-audit';
import {closureConflict} from '../../../lib/group-plan';
import {publicationProblem} from '../../../lib/rotation-publication';
import {rosterDraftKind,rosterDraftProblem,rosterPublicationProblem} from '../../../lib/rotation-roster';
import {reviewInstruction} from '../../../lib/instructional-outbox';
import {latestReviewFirst} from '../../../lib/safety-incidents';
import {transferKind,transferChange,transferHold,transferTprHold} from '../../../lib/school-transfers';
import {yardKinds,yardChange} from '../../../lib/yard-rotation';
import {roadGroupIssue,roadGroupSource,roadGroupWatchIssue} from '../../../lib/road-group';
import {campusWorkflowChange,campusWorkflowKinds} from '../../../lib/campus-workflows';
import {getWorkspaceAccess,canWrite,canRead,projectRecord} from '../../../lib/workspace-access';
import {database} from '../../../lib/storage';
import {academicReviewIssue,historicalExamIssue} from '../../../lib/historical-theory';
import {needsTheoryTarget,instructionHours,validateRecord,preserveHistory,today,RecordData as R} from '../../../lib/training';
import {validateAdmissions,appointmentConflict,classRoster,enrollmentChecks} from '../../../lib/admissions';
export const dynamic='force-dynamic';
import {campusAllowed,campusOf,validateEnterprise,restrictedCategories} from '../../../lib/enterprise';
import {graduationReadiness} from '../../../lib/enterprise';
import {trainingFollowUps} from '../../../lib/actions';
import {promoteEligibleStudent} from '../../../lib/yard-promotion';
import {validateStaffShift,staffShiftConflicts} from '../../../lib/staff-scheduling';
import {validateStaffUnavailability,availabilityRecordProblem,unavailableForLesson} from '../../../lib/staff-availability';
import {validateTrainingDispatch,dispatchRecordProblem,unresolvedVehicleDefects} from '../../../lib/training-dispatch';
import {validateEmploymentOffer} from '../../../lib/employment-offers';
import {validateSponsorship} from '../../../lib/sponsor-funding';
import {validateCampusReadiness} from '../../../lib/campus-readiness';
import {validateLaunchEvidence,launchAreas} from '../../../lib/launch-acceptance';
import {validateStaffCredential} from '../../../lib/staff-credentials';
import {validateTprTracking} from '../../../lib/tpr-preflight';
import {validateSafetyRecord} from '../../../lib/safety-incidents';
import {validateLessonRecord,validateLessonLinks} from '../../../lib/lesson-checkoffs';
import {validateGrowth,preserveGrowth,growthLinkProblem} from '../../../lib/growth';
import {holdDecision} from '../../../lib/application-hold';
import {applicationFields,applicationTemplate} from '../../../lib/process-form';
import {mailIssue,mailSnapshot} from '../../../lib/office-mail';
import {sponsorDecision} from '../../../lib/sponsor-review';
import {deskUpdate} from '../../../lib/desk-checks';
import {visitIssue,reviewIssue} from '../../../lib/admission-followup';
import {assignmentIssue} from '../../../lib/assignment-workflow';
import {validateCalendarRecord} from '../../../lib/school-calendar';
import {campusClosedFor,closureScheduleChanges,closureTrainingEntryProblem} from '../../../lib/school-closure';
import {validateDailyReview} from '../../../lib/driver-training-plan';
import {chargeLinkIssue,invoiceIssue,linkedInvoiceIssue} from '../../../lib/funding-invoices';
import {validateSchoolKnowledge,canViewSchoolKnowledge} from '../../../lib/school-knowledge';
const kinds=[dutyKind,dutyRestKind,historicalDraftKind,paperTrainingKind,'management-decisions','academic-review','enterprise-work',attendanceAuditKind,contactKind,'rotation-days',rosterDraftKind,'instructional-outbox',transferKind,...campusWorkflowKinds,...yardKinds,'students','leads','tasks','fleet','funding','finance','courses','staff','settings','quizzes','lessons','schedules','classes','appointments','enrollments','campuses','partners','mous','contracts','templates','messages','tpr','referrals','shifts','employment-offers','training-assignments','vehicle-checks','staff-unavailability','sponsorships','campus-readiness','staff-credentials','safety-incidents','safety-reviews','curriculum-units','unit-evidence','daily-lesson-reviews','funding-invoices','launch-acceptance','announcements','closures','school-knowledge'];
export async function GET(){
 const access=await getWorkspaceAccess();if(!access)return Response.json({error:'Sign in required'},{status:401});
 try{
  const db=database();
  const [rows,log]=await Promise.all([
   db.prepare('SELECT * FROM records WHERE owner = ? ORDER BY updated DESC').bind(access.scope).all(),
   db.prepare("SELECT id,owner,record_id,action,at,payload,actor,revision FROM audit WHERE owner = ? AND record_id != '__workspace__' ORDER BY at DESC LIMIT 200").bind(access.scope).all()
  ]);
  // Parse each record once. Re-parsing the whole school for every row and audit
  // item caused a quadratic full-workspace refresh after training saves.
  const all:R[]=rows.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));
  const byId=new Map(all.map(r=>[r.id,r]));
  const readable=(r:R)=>canRead(access.role,r.kind)&&(r.kind!=='management-decisions'||authority(access.role)||r.field==='School graduation')&&
   (r.kind!=='enterprise-work'||permittedWork(access.role,r,access.employeeId))&&
   (r.kind==='school-knowledge'?canViewSchoolKnowledge(access.role,r)&&(r.campusId==='__school__'||campusAllowed(access.role,access.campusIds,r,all)):
    campusAllowed(access.role,access.campusIds,r,all));
  const audit=['Instructor','Front desk'].includes(access.role)?[]:log.results.filter((l:any)=>{
   const r=byId.get(l.record_id);
   return (r?.kind!=='management-decisions'||authority(access.role))&&!outreachKinds.includes(r?.kind||'')&&
    (access.role==='Owner'||!!r&&readable(r));
  });
  return Response.json({records:all.filter(readable).map(r=>projectRecord(r,access.role)),audit,workspace:{employeeId:access.employeeId,role:access.role,shared:access.scope!==access.user.userId,campusIds:access.campusIds}},{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('Record load unavailable',e);return Response.json({error:'Unable to load records. Please retry.'},{status:503});}
}
export async function POST(req:Request){const access=await getWorkspaceAccess();if(!access)return Response.json({error:'Sign in required'},{status:401});if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'Invalid origin'},{status:403});
 try{
 const body:any=await req.json(),compact=body.roadInterval;let list:R[]=body.records;
 const fail=(error:string,status=400)=>Response.json({error},{status});
 if(compact!==undefined){
  if(body.records!==undefined||body.studentEdit||body.verifiedTimer||compact?.confirmed!==true||typeof compact.groupId!=='string'||!compact.groupId||compact.groupId.length>100||!Array.isArray(compact.entries)||!compact.entries.length||compact.entries.length>60||
   new Set(compact.entries.map((e:any)=>e?.studentId)).size!==compact.entries.length||compact.entries.some((e:any)=>!e||typeof e.studentId!=='string'||!Number.isSafeInteger(e.revision)||e.revision<1||e.session?.source!==roadGroupSource||e.session?.roadGroupId!==compact.groupId||JSON.stringify(e.session).length>5000))return fail('Confirm one actual road interval with distinct participants.');
  if(!trainingWriter(access.role))return fail('Instructional write access required.',403);
 }else if(!Array.isArray(list)||!list.length||list.length>60||new Set(list.map(r=>r.id)).size!==list.length)return fail('Invalid record batch');
 const db=database(),now=new Date().toISOString();
 const guard:any=await db.prepare("SELECT MAX(revision) AS revision FROM audit WHERE owner = ? AND record_id = '__workspace__'").bind(access.scope).first();
 const guardRevision=Number(guard?.revision||0)+1;
 const rows=await db.prepare('SELECT * FROM records WHERE owner = ?').bind(access.scope).all();
 const current:R[]=rows.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,kind:r.kind,revision:r.revision}));const updates:R[]=[];
 if(compact){
  list=[];
  for(const e of compact.entries){
   const prior=current.find(r=>r.id===e.studentId&&r.kind==='students');
   if(!prior||!campusAllowed(access.role,access.campusIds,prior,current))return fail('A road participant is unavailable or outside your campus.',403);
   if(prior.revision!==e.revision)return fail(prior.name+': record changed. Refresh before reviewing the interval.',409);
   list.push({...prior,sessions:[...(prior.sessions||[]),e.session]});
  }
 }
 let posting:any=null;
 if(body.studentEdit){
  if(body.studentEdit!==true)return Response.json({error:'Invalid profile save request.'},{status:400});
  const profile=list.at(-1);
  if(!profile||profile.kind!=='students'||!(list.length===1||list.length===2&&list[0].kind==='management-decisions')||body.verifiedTimer)
   return Response.json({error:'Review one student at a time.'},{status:400});
  const prior=current.find(x=>x.id===profile.id&&x.kind==='students');
  if(!prior||!profile.revision||prior.revision!==profile.revision)return Response.json({error:'The student changed. Keep a copy of your edits and reopen the record.'},{status:409});
  if(!campusAllowed(access.role,access.campusIds,prior,current))return Response.json({error:'This student is outside your campus access.'},{status:403});
  if(profile.status!==prior.status&&authority(access.role)&&['Enrolled','Classroom','Waiting for permit','Yard','Road'].includes(profile.status)&&list.length===1&&decisionFor(current,prior,'Training phase'))
   return Response.json({error:'A management correction controls this phase. Use Management Override to change it.'},{status:409});
 }
 if(body.verifiedTimer){
  const {id,revision,confirmed}=body.verifiedTimer;
  if(!trainingWriter(access.role)||!access.employeeId||confirmed!==true||list.length!==1)return Response.json({error:'Assigned employee confirmation required.'},{status:403});
  const s=current.find(x=>x.kind==='students'&&x.id===list[0].id);
  if(!s||!campusAllowed(access.role,access.campusIds,s,current))return Response.json({error:'Student unavailable.'},{status:403});
  const w:any=await db.prepare('SELECT * FROM training_watch WHERE id=? AND employee=? AND student=? AND campus=? AND revision=?').bind(id,access.employeeId,s.id,s.campusId,revision).first();
  const campus=current.find(c=>c.kind==='campuses'&&c.id===s.campusId&&c.status==='Active');
  if(!w||!campus)return Response.json({error:'Refresh the assigned session.'},{status:409});
  try{
   const additions=verifiedEntries(w,s,watchZone(campus));
   list[0]={...s,sessions:[...(s.sessions||[]),...additions]};
   posting=w;
  }catch(e:any){return Response.json({error:e.message},{status:409})}
 }

 if(list.some(x=>x?.kind==='management-decisions')){
  const paired=body.studentEdit===true&&list.length===2&&list[0]?.kind==='management-decisions'&&['School graduation','Training phase'].includes(list[0].field)&&
   list[1]?.kind==='students'&&list[1].id===list[0].target&&list[1].revision===list[0].targetRevision&&list[1].campusId===list[0].campusId;
  if(!authority(access.role)||(!paired&&list.length!==1))return Response.json({error:'A manager or owner must review one change at a time.'},{status:403});
  try{
   const {record,change}=decide(list[0],current,access,now);
   list[0]=record;
   if(paired){
    const prior=current.find(x=>x.id===record.target)!;
    if(list[1].status!==(change||prior).status)throw Error('The training phase must match the reviewed change.');
   }else if(change)list.push(change);
  }catch(e:any){return Response.json({error:e.message},{status:409})}
 }
 const classroomRows=list.filter(s=>s.kind==='students'&&Array.isArray(s.sessions)&&s.sessions.slice(current.find(r=>r.id===s.id)?.sessions?.length||0).some((x:any)=>x?.source===classroomSource||x?.externalAttendanceId!==undefined||String(x?.id).startsWith('poli:')));
 if(classroomRows.some(s=>!campusAllowed(access.role,access.campusIds,s,current)||!canWrite(access.role,s.kind)||!current.some(r=>r.id===s.id&&campusAllowed(access.role,access.campusIds,r,current))))return Response.json({error:'Classroom import outside authorized campus or role.'},{status:403});
 const importIssue=classroomImportIssue(list,current,access.role,now);if(importIssue)return Response.json({error:importIssue},{status:409});
 for(const s of classroomRows){
  const previous=current.find(r=>r.id===s.id);
  for(const entry of s.sessions.slice(previous?.sessions?.length||0))if(entry?.source===classroomSource){
   const watches=await db.prepare("SELECT campus,day,student,state,events FROM training_watch WHERE campus=? AND day=? AND student=? AND state!='Excluded'").bind(s.campusId,entry.date,s.id).all();
   const conflict=classroomWatchIssue(s,entry,current,watches.results,now);if(conflict)return Response.json({error:conflict},{status:409});
   Object.assign(entry,{createdAt:now,recordedBy:access.user.email});
  }
 }
 const roadStudents=list.filter(s=>s.kind==='students'&&Array.isArray(s.sessions)&&s.sessions.slice(current.find(r=>r.id===s.id)?.sessions?.length||0).some((x:any)=>x.source===roadGroupSource||x.roadGroupId!==undefined));
 if(roadStudents.some(s=>!campusAllowed(access.role,access.campusIds,s,current)||!canWrite(access.role,s.kind)))return Response.json({error:'Road group outside authorized campus or role.'},{status:403});
 const roadIssue=roadGroupIssue(list,current,access.role,access.user.email,now);if(roadIssue)return Response.json({error:roadIssue},{status:409});
 if(roadStudents.length){
  const roadStudent=roadStudents[0],road=roadStudent.sessions.at(-1);
  const watches=await db.prepare("SELECT campus,day,student,unit,employee,state,events FROM training_watch WHERE campus=? AND day=? AND state!='Excluded'").bind(roadStudent.campusId,road.date).all();
  const conflict=roadGroupWatchIssue(list,current,watches.results,now);if(conflict)return fail(conflict,409);
  // Only append the reviewed road entry to the authoritative profile. Never
  // overwrite protected student data from an instructor's projected record.
  for(const s of roadStudents){
   const prior=current.find(r=>r.id===s.id)!;
   if(prior.revision!==s.revision||preserveHistory(prior,s))return fail(s.name+': training history changed. Refresh and review the interval.',409);
  }
  list=roadStudents.map(s=>{const prior=current.find(r=>r.id===s.id)!;return {...prior,sessions:[...(prior.sessions||[]),{...s.sessions.at(-1),createdAt:now,recordedBy:access.user.email}]};});
 }
 const proposed=[...current.filter(x=>!list.some(r=>r.id===x.id)),...list];
 for(let r of list){if(!canWrite(access.role,r.kind))return Response.json({error:'Your school role cannot change this record.'},{status:403});if(!r||!kinds.includes(r.kind)||JSON.stringify(r).length>300000)return Response.json({error:'Invalid record'},{status:400});const persisted=current.find(x=>x.id===r.id);const problem=validateRecord(r,persisted)||validateCalendarRecord(r)||validateAdmissions(r)||validateEnterprise(r,r.kind==='students'&&r.status==='Graduated'&&!current.some(x=>x.id===r.id&&x.status==='Graduated')?proposed:[],persisted)||validateGrowth(r)||validateStaffShift(r)||validateStaffUnavailability(r)||validateEmploymentOffer(r)||validateTrainingDispatch(r)||validateTprTracking(r)||validateSponsorship(r)||validateCampusReadiness(r)||validateStaffCredential(r)||validateSafetyRecord(r)||validateLessonRecord(r)||validateSchoolKnowledge(r)||validateLaunchEvidence(r);if(problem)return Response.json({error:problem},{status:400});const old=current.find(x=>x.id===r.id);
 if(r.kind===historicalDraftKind){
  const issue=historicalDraftProblem(r,old,current,today());
  if(issue)return Response.json({error:issue},{status:409});
  r={id:r.id,kind:r.kind,name:'Historical activity evidence draft',campusId:r.campusId,studentId:r.studentId,status:'Pending evidence review',input:historicalDraftInput(r.input),draftedAt:now,draftedBy:access.user.email};
 }
 if(r.kind===paperTrainingKind){
  const issue=paperTrainingProblem(r,old,current,list,access.role,today());
  if(issue)return Response.json({error:issue},{status:409});
  r=paperTrainingRecord(r,now,access.user.email);
 }
 if(r.kind==='academic-review'){
  const issue=academicReviewIssue(r,current,access.role,today());
  if(issue||old||list.length!==1)return Response.json({error:issue||'Submit one new review at a time.'},{status:409});
  if(!await db.prepare('SELECT key FROM school_files WHERE owner=? AND student=? AND campus=? AND key=? AND category=?').bind(access.scope,r.studentId,r.campusId,r.documentKey,'Other').first())return Response.json({error:'Supporting file is unavailable for this student.'},{status:409});
  const {id,kind,studentId,campusId,category,date,reference,documentKey,status}=r;
  r={id,kind,studentId,campusId,category,date,reference,documentKey,status,name:category,reviewedBy:access.user.email,reviewedAt:now};
 }
 if(r.kind==='students'){
  const issue=historicalExamIssue(r,old,current,access.role,today());
  if(issue)return Response.json({error:issue},{status:400});
 }
 const attribution=attributionIssue(r,old,proposed,access.role);
 if(attribution)return Response.json({error:attribution},{status:400});
 if(r.kind==='students')delete r.enrollmentDocumentStatus;
 if(r.kind==='enterprise-work'||old?.kind==='enterprise-work'){
  if(r.kind!=='enterprise-work'||old&&old.kind!=='enterprise-work'||old&&!permittedWork(access.role,old,access.employeeId))return Response.json({error:'Restricted department record.'},{status:403});
  if(old&&Number(r.revision)!==Number(old.revision))return Response.json({error:'Reload the updated work item.'},{status:409});
  if(r.workType==='Student support request'&&!permittedWork(access.role,r,access.employeeId))return Response.json({error:'Only management may assign another case manager.'},{status:403});
  if(r.workType==='Approval request'&&['Complete','Cancelled'].includes(r.status)){
   if(!old||old.assignedTo!==access.employeeId||old.createdBy===access.user.email||!access.employeeId)return Response.json({error:'Only the assigned independent reviewer can decide this request.'},{status:403});
   if(['assignedTo','category','details','name','due','linkedId'].some(k=>(r[k]||'')!==(old[k]||'')))return Response.json({error:'Save request changes before making a decision.'},{status:400});
  }
  if(applicationTemplate(r)&&proposed.some(x=>x.id!==r.id&&x.campusId===r.campusId&&applicationTemplate(x)))return Response.json({error:'Retire the other campus application form before publishing.'},{status:409});
  let confirmation;
  if(r.workType==='Correspondence'){
   if(!permittedWork(access.role,r,access.employeeId))return Response.json({error:'Correspondence is restricted.'},{status:403});
   const problem=mailIssue(r,old,[...current,...list.filter(x=>!current.some(y=>y.id===x.id))],access.role,access.employeeId||'');
   if(problem)return Response.json({error:problem},{status:400});
   if(r.fileKey&&!await db.prepare('SELECT key FROM school_files WHERE owner=? AND student=? AND campus=? AND category=? AND key=?').bind(access.scope,r.linkedId,r.campusId,r.requestedFile,r.fileKey).first())return Response.json({error:'Verified campus file unavailable.'},{status:400});
   if(list.some(x=>x.id!==r.id&&(x.id===r.linkedId||x.workType==='Correspondence'&&x.linkedId===r.linkedId&&x.category===r.category&&x.name?.trim().toLowerCase()===r.name?.trim().toLowerCase())))return Response.json({error:'Save linked changes separately and remove duplicates.'},{status:409});
   confirmation=mailSnapshot(r,old,access.user.email,now);
  }
  if(r.workType==='Sponsor allocation'){
   if(!enterpriseManagers.includes(access.role))return Response.json({error:'Manager required.'},{status:403});
   if(list.length!==1||typeof r.paymentId!=='string')return Response.json({error:'Review one receipt at a time.'},{status:400});
   const payment=await db.prepare(`SELECT p.*,c.status AS chargeStatus,v.id AS voided FROM billing_payments p
    JOIN billing_charges c ON c.id=p.charge_id AND c.owner=p.owner AND c.campus=p.campus AND c.student=p.student
    LEFT JOIN billing_payment_reversals v ON v.payment_id=p.id AND v.owner=p.owner
    WHERE p.owner=? AND p.id=? AND p.campus=? AND p.student=?`).bind(access.scope,r.paymentId,r.campusId,r.linkedId).first();
   const decision=sponsorDecision(r,old,current,payment,access.role,access.user.email,now);
   if('error' in decision)return Response.json({error:decision.error},{status:400});
   confirmation=decision.value;
   r={...r,...confirmation};
  }
  if(r.workType==='Desk checklist'){
   const campus=current.find(x=>x.kind==='campuses'&&x.id===r.campusId);
   confirmation=campus&&deskUpdate(r,old,campus,now,access.user.email);
   if(!confirmation)return Response.json({error:'Review the campus day and next required step.'},{status:409});
   r={...r,...confirmation};
  }
  const issue=workProblem(r,old,proposed,access.role)||formIssue(r,old,current);if(issue)return Response.json({error:issue},{status:400});
  r={id:r.id,kind:r.kind,revision:r.revision,campusId:r.campusId,section:r.section,workType:r.workType,name:r.name,status:r.status,details:String(r.details||''),sourceUrl:r.sourceUrl||'',sourceDate:r.sourceDate||'',
   assignedTo:r.assignedTo||'',
   ...(r.workType==='Visitor check-in'&&r.hostId?{hostId:r.hostId,appointmentId:r.appointmentId||''}:{}),
   ...(r.section==='catalyst'?{origin:r.origin,territory:r.territory,action:r.action,publishedDate:r.publishedDate||'',...(r.workType==='Enrollment & revenue'?{seats:r.seats,probability:r.probability}:{})}:{}),
   ...(r.workType==='Workflow rule'?{trigger:r.trigger,condition:r.condition,priority:r.priority}:{}),
   ...(r.workType==='Quality review'?{category:r.category,evidenceId:r.evidenceId,score:r.score,remediation:r.remediation||'',outcome:r.outcome||''}:{}),
   ...formData(r,old,current),...confirmation,
   ...(r.workType==='Inventory item'?inventoryFields(r,old,now,access.user.email):{}),
   ...(r.workType==='Enrollment forecast'?{assumptions:r.assumptions}:{}),
   ...(r.section==='research'?{relevance:r.relevance,recommendation:r.recommendation,publishedDate:r.publishedDate||''}:{}),
   ...(['Approval request','Student support request'].includes(r.workType)?{category:r.category,outcome:r.outcome||''}:{}),
   due:r.due||'',linkedId:r.linkedId||'',amount:r.amount??'',createdAt:old?.createdAt||now,createdBy:old?.createdBy||access.user.email,updatedAt:now,updatedBy:access.user.email,reviewedBy:(r.status==='Complete'||r.workType==='Approval request'&&r.status==='Cancelled')?access.user.email:old?.reviewedBy,reviewedAt:(r.status==='Complete'||r.workType==='Approval request'&&r.status==='Cancelled')?now:old?.reviewedAt};
 }
 if(r.kind==='enrollments'&&r.workflowVersion!=='360')delete r.applicationFields;
 if(r.kind==='enrollments'&&(r.workflowVersion==='360'||old?.workflowVersion==='360')){
  if(r.workflowVersion!=='360'||old&&Number(r.revision)!==Number(old.revision))return Response.json({error:'Reload the enrollment workflow.'},{status:409});
  const student=proposed.find(x=>x.kind==='students'&&x.id===r.studentId);
  const hold=holdDecision(r,old,current,access.role,access.user.email,now);
  if(hold.issue)return Response.json({error:hold.issue},{status:400});
  delete r.holdRequest;
  r.holdHistory=hold.history;
  const custom=applicationFields(r,old,current);
  if(custom.issue)return Response.json({error:custom.issue},{status:400});
  if(custom.value)r.applicationFields=custom.value;
  else delete r.applicationFields;
  const issue=enrollmentProblem(r,old,student,proposed,access.role);if(issue)return Response.json({error:issue},{status:400});
  if(r.status==='Enrolled'){
   const original=current.find(x=>x.kind==='students'&&x.id===r.studentId);
   const verified=new Set<string>();
   for(const category of enrollmentDocumentCategories){const document=latestEvidence(original,category);if(document?.verified===true&&await db.prepare('SELECT key FROM school_files WHERE key=? AND owner=? AND campus=? AND student=? AND category=?').bind(document.key,access.scope,r.campusId,r.studentId,category).first())verified.add(category);}
   if(['Agency sponsorship','Employer sponsorship'].includes(r.fundingMethod)){
    const funding=current.find(x=>x.kind==='sponsorships'&&x.studentId===r.studentId&&x.agencyId===r.sponsorId&&x.campusId===r.campusId&&x.status==='Authorized');
    const proof=original?.documents?.find((d:any)=>d.key===funding?.authorizationDocumentKey&&d.category==='Funding authorization'&&d.verified===true);
    if(!funding||!proof||!await db.prepare('SELECT key FROM school_files WHERE key=? AND owner=? AND campus=? AND student=? AND category=?').bind(proof.key,access.scope,r.campusId,r.studentId,'Funding authorization').first())return Response.json({error:'Verify the original sponsorship authorization before approval.'},{status:409});
   }
   if(!enrollmentGate(r,student,proposed,c=>verified.has(c)).every(Boolean))return Response.json({error:'Complete all ten steps, verify the original documents, confirm funding and select an available seat.'},{status:409});
   r={...r,enrolledAt:now,approvedBy:access.user.email};
  }
 }
 if(r.kind==='students'&&(r.enrollment360Draft||old?.enrollment360Draft)){
  if(!enterpriseAdmissions.includes(access.role))return Response.json({error:'Admissions must manage this pending profile.'},{status:403});
  if(old&&Number(r.revision)!==Number(old.revision))return Response.json({error:'Reload the updated student profile.'},{status:409});
  const e=proposed.find(x=>x.kind==='enrollments'&&x.id===r.enrollmentId&&x.workflowVersion==='360'&&x.studentId===r.id&&x.campusId===r.campusId);
  if(!e||old&&old.enrollmentId&&old.enrollmentId!==e.id)return Response.json({error:'Use the linked Enrollment 360 application.'},{status:400});
  if(!old&&current.some(x=>x.kind==='students'&&matchesIdentity(r,x)))return Response.json({error:'Possible existing student. Review the existing profile before creating another.'},{status:409});
  if(old&&!old.enrollment360Draft&&(old.status!=='Enrollment pending'||old.classId||(old.sessions||[]).length))return Response.json({error:'Existing active or historical student requires registrar review, not re-enrollment.'},{status:409});
  if(e.status==='Enrolled'&&(!old?.enrollment360Draft||!enterpriseManagers.includes(access.role)||!list.some(x=>x.id===e.id&&x.status==='Enrolled')))return Response.json({error:'Approve enrollment and student together.'},{status:403});
  if(e.status==='Enrolled'){
   if(JSON.stringify(r.documents||[])!==JSON.stringify(old?.documents||[])||['yardClearance','theorySignoff','testResult','drugScreen','clpNumber','medicalQualification'].some(k=>JSON.stringify(r[k]??null)!==JSON.stringify(old?.[k]??null)))return Response.json({error:'Approval must preserve verified files and existing training clearance evidence.'},{status:409});
   const cls=proposed.find(x=>x.kind==='classes'&&x.id===e.classId&&x.campusId===e.campusId);if(!cls)return Response.json({error:'Choose an approved campus class.'},{status:400});
   const plan=studentPlanningTargets(cls,proposed);if(Object.entries(plan).some(([k,v])=>JSON.stringify(r[k]??null)!==JSON.stringify(v??null))||r.program!==cls.program||r.startDate!==cls.startDate||Number(r.tuition)!==Number(e.tuition))return Response.json({error:'Student program, tuition and training targets must match the approved class and quote.'},{status:400});
  }
  if(e.status!=='Enrolled'&&(!r.enrollment360Draft||r.classId||r.status!=='Enrollment pending'||r.theorySignoff||r.testResult||r.yardClearance))return Response.json({error:'Pending profile cannot reserve a seat.'},{status:403});
  if(JSON.stringify(r.sessions||[])!==JSON.stringify(old?.sessions||[])||JSON.stringify(r.evaluations||[])!==JSON.stringify(old?.evaluations||[])||JSON.stringify(r.assessments||[])!==JSON.stringify(old?.assessments||[]))return Response.json({error:'Enrollment cannot create or change instructional evidence.'},{status:403});
 }
 if(r.kind===dutyRestKind){if(list.length!==1)return Response.json({error:"Review one student rest log at a time."},{status:409});try{r=dutyRestChange(r,old,current,access.role,access.user.email,now)}catch(e:any){return Response.json({error:e.message},{status:409})}}
 if(r.kind===dutyKind){if(!campusAllowed(access.role,access.campusIds,r,current))return Response.json({error:'This student is outside your campus access.'},{status:403});if(campusClosedFor(current,r.campusId,r.date))return Response.json({error:'Campus Closed — Non-Instructional. No attendance or hours may be recorded.'},{status:409});try{r=dutyChange({...r,employeeId:access.employeeId},old,current,access.role,access.user.email,now)}catch(e:any){return Response.json({error:e.message},{status:409})}}
 if(r.kind===attendanceAuditKind){const issue=attendanceAuditProblem(r,old,proposed);if(issue)return Response.json({error:issue},{status:400});r={id:r.id,kind:r.kind,name:'PoliSchool attendance snapshot',status:r.status,campusId:r.campusId,studentId:r.studentId,source:r.source,asOf:r.asOf,sourceAttended:r.sourceAttended,sourceOffered:r.sourceOffered,sourceNotes:r.sourceNotes,...(r.sourceReportedAttended!=null?{sourceReportedAttended:r.sourceReportedAttended,sourceReportedOffered:r.sourceReportedOffered}:{}),auditedAt:now,auditedBy:access.user.email};}if(r.kind===contactKind){const issue=programContactProblem(r,old,proposed,today());if(issue)return Response.json({error:issue},{status:400});r=r.status==='Voided'?{id:r.id,kind:r.kind,name:'Texas program contact correction',status:r.status,campusId:r.campusId,studentId:r.studentId,correctionOf:r.correctionOf,notes:r.notes,reviewedAt:now,reviewedBy:access.user.email}:{id:r.id,kind:r.kind,name:'Texas program contact hours',status:r.status,campusId:r.campusId,studentId:r.studentId,category:r.category,date:r.date,start:r.start,end:r.end,breakMinutes:r.breakMinutes,hours:r.hours,notes:r.notes,reviewedAt:now,reviewedBy:access.user.email};}if(closureConflict(r,old,[...current,...list]))return Response.json({error:'Campus closed. Review the campus calendar.'},{status:409});
 if(r.kind===rosterDraftKind){
  if(!campusAllowed(access.role,access.campusIds,r,current))return Response.json({error:'Outside campus scope.'},{status:403});
  const problem=rosterDraftProblem(r,old,current,today());
  if(problem)return Response.json({error:problem},{status:409});
  const {id,kind,campusId,date,status,fullDay,blocks,baseId,baseRevision,revision}=r;
  r={id,kind,campusId,date,status,fullDay,blocks,baseId,baseRevision,revision,name:'Reporting roster draft '+date};
 }
 if(r.kind==='rotation-days'){
  if(!campusAllowed(access.role,access.campusIds,r,current))return Response.json({error:'Outside campus scope.'},{status:403});
  const rosterEdit=typeof r.rosterDraftId==='string';
  const problem=rosterEdit?rosterPublicationProblem(r,old,current,today()):publicationProblem(r,old,current,list);
  if(problem)return Response.json({error:problem},{status:409});
  const {id,kind,campusId,date,status,fullDay,revision}=r;
  r={blocks:rosterEdit?r.blocks:old?.blocks,coverage:old?.coverage,id,kind,campusId,date,status,fullDay,revision,name:'Training rotation '+date,publishedAt:now,publishedBy:access.user.email,reason:String(r.reason||'').slice(0,500)};
 }
 if(r.kind==='instructional-outbox'){
  if(list.length!==1||!campusAllowed(access.role,access.campusIds,r,current))return Response.json({error:'Review one authorized lesson at a time.'},{status:403});
  const reviewed=reviewInstruction(r,old,current,access.user.email,now);
  if(!reviewed)return Response.json({error:'Check completed lesson, unique attendance evidence and review sequence. Flag corrected evidence before retrying.'},{status:409});
  r=reviewed;
 }
 if(r.intelligenceManaged||old?.intelligenceManaged)return Response.json({error:'Use the Intelligence assignment workflow for completion, review or cancellation.'},{status:403});if(r.kind===transferKind){const issue=transferChange(r,old,proposed,access.user.email,now);if(issue)return Response.json({error:issue},{status:400});}if(yardKinds.includes(r.kind)||old&&yardKinds.includes(old.kind)){
  if(old&&(old.kind!==r.kind||old.campusId!==r.campusId))return Response.json({error:'Record type and campus are fixed.'},{status:400});
  if(!campusAllowed(access.role,access.campusIds,r,proposed))return Response.json({error:'This campus is outside your assigned scope.'},{status:403});
  const issue=yardChange(r,old,proposed,access.role,access.user.email,now);
  if(issue)return Response.json({error:issue.error},{status:issue.status});
 }if(campusWorkflowKinds.includes(r.kind)||old&&campusWorkflowKinds.includes(old.kind)){
  if(old&&old.kind!==r.kind)return Response.json({error:'Record type cannot change.'},{status:400});
  if(!campusAllowed(access.role,access.campusIds,r,proposed))return Response.json({error:'This campus is outside your assigned scope.'},{status:403});
  const issue=campusWorkflowChange(r,old,proposed,access.role,access.user.email,now);
  if(issue)return Response.json({error:issue.error},{status:issue.status});
 }if(r.kind==='school-knowledge'){if(r.campusId==='__school__'&&!['Owner','Regional admin'].includes(access.role))return Response.json({error:'Only school leadership may publish schoolwide guidance.'},{status:403});if(old&&r.kind!==old.kind)return Response.json({error:'Document kind cannot change.'},{status:400});if(old&&old.kind==='school-knowledge'){const immutable=['campusId','history'];if(r.campusId!==old.campusId)return Response.json({error:'Move policy to another campus by creating a new policy with approval.'},{status:403});if(JSON.stringify(r.history||[])!==JSON.stringify(old.history||[]))return Response.json({error:'Policy revision history is managed by the server.'},{status:403});}}if(r.kind==='students'&&access.role==='Instructor'){
  if(!old)return Response.json({error:'Instructors cannot create enrollment records.'},{status:403});
  const protectedKeys=['name','status','campusId','classId','cohort','email','phone','address','tuition','fundingType','sponsor','registrationStatus','yardClearance','drugScreen','documents','ssn','dob','licenseNumber','clpNumber'];
  if(protectedKeys.some(key=>r[key]!==undefined&&JSON.stringify(r[key])!==JSON.stringify(old[key])))return Response.json({error:'Instructor access is limited to training records. Enrollment, contact, funding and graduation changes require school administration.'},{status:403});
 }
 if(r.kind==='staff'&&(r.ownerTimeClockEmail||'')!==(old?.ownerTimeClockEmail||'')){
  const loginEmail=access.user.email.toLowerCase();
  if(access.role!=='Owner'||(r.ownerTimeClockEmail!==''&&r.ownerTimeClockEmail!==loginEmail)){
   return Response.json({error:'Owners may link only their own signed-in email for time clock access.'},{status:403});
  }
  if(r.ownerTimeClockEmail&&proposed.some(x=>x.kind==='staff'&&x.id!==r.id&&
   (String(x.email||'').toLowerCase()===loginEmail||x.ownerTimeClockEmail===loginEmail))){
   return Response.json({error:'This login already belongs to another employee time-clock profile.'},{status:409});
  }
 }
 const lifecycleChanged=r.kind==='students'&&old&&['academicStatus','operationalStatus','holdStatus','dmvTestingStatus','supplementalTrainingEligible'].some(k=>JSON.stringify(r[k]??null)!==JSON.stringify(old[k]??null));
 if(lifecycleChanged&&!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only campus management may change independent student lifecycle controls.'},{status:403});
 if(lifecycleChanged&&String(r.lifecycleStatusReason||'').trim().length<12)return Response.json({error:'Lifecycle changes require a documented management reason of at least 12 characters.'},{status:400});
 if(r.kind==='students'&&old){
  const allowed={academicStatus:['Applicant','In progress','Graduated','Withdrawn'],operationalStatus:['Active','Inactive','Review required'],holdStatus:['Off Hold','On Hold'],dmvTestingStatus:['Not recorded','Eligible for DMV testing','Scheduled','Partial pass','Passed','Failed','Retest required','CDL issued']};
  for(const [field,values] of Object.entries(allowed))if(r[field]!=null&&!values.includes(r[field]))return Response.json({error:'Select a supported '+field+' value.'},{status:400});
  if(r.supplementalTrainingEligible!=null&&typeof r.supplementalTrainingEligible!=='boolean')return Response.json({error:'Supplemental training eligibility must be explicitly selected.'},{status:400});
  if(lifecycleChanged)r.lifecycleStatusReason=String(r.lifecycleStatusReason).trim().slice(0,1000);
 }
 if(r.kind==='students'&&r.yardClearance!==old?.yardClearance&&!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only school management can record drug-screen clearance for yard eligibility.'},{status:403});if(old&&r.kind==='staff-unavailability')return Response.json({error:'Staff availability entries are permanent history. Create a separate restored entry instead of editing.'},{status:403});
 if(r.kind==='shifts'){
  if(r.status==='Completed')return Response.json({error:'Work schedules are plans, not clock punches. Verified timesheet completion is not available here.'},{status:403});
  if(r.status==='Confirmed'){
   const published=current.find(x=>x.kind==='rotation-days'&&x.campusId===r.campusId&&x.date===r.date);
   if(published&&old?.status==='Planned'&&!list.some(x=>x.kind==='rotation-days'&&x.id===published.id))
    return Response.json({error:'Review and republish this day with a revision reason.'},{status:409});
   if(!['Owner','Campus manager'].includes(access.role)||!old||!['Planned','Confirmed'].includes(old.status))return Response.json({error:'Review a saved draft with campus management first.'},{status:403});
   if(['campusId','studentId','employeeId','unitId','date','start','end','phase','supplemental','lessonObjective','routeName'].some(k=>r[k]!==old[k]))return Response.json({error:'Save the revised draft before publishing.'},{status:409});
   if(current.some(x=>x.kind==='closures'&&x.status==='Confirmed'&&x.campusId===r.campusId&&x.startDate<=r.date&&x.endDate>=r.date))return Response.json({error:'Campus closed.'},{status:409});
  }
  if(old?.status==='Confirmed'&&r.status==='Planned')return Response.json({error:'Cancel or replace a published lesson.'},{status:409});
  if(!old&&r.status==='Cancelled')return Response.json({error:'Only a saved shift may be cancelled.'},{status:403});
  if(old&&['Completed','Cancelled'].includes(old.status))return Response.json({error:'Completed and cancelled staff shifts cannot be rewritten.'},{status:403});
  if(old&&((old.status==='Approved'&&r.status!=='Cancelled')||r.status==='Cancelled')){
   const fields=['employeeId','campusId','date','start','end','breakMinutes'];
   if(fields.some(key=>JSON.stringify(r[key])!==JSON.stringify(old[key])))return Response.json({error:'Keep an approved shift intact. Cancel it and create a new shift for coverage changes.'},{status:403});
  }
  if(r.status==='Cancelled'&&old&&r.status!==old.status)r={...r,cancellationNote:'Staff schedule changed; review coverage before training'};
 }
if(r.kind==='staff-unavailability'&&['recordedBy','recordedAt'].some(k=>r[k]!=null))return Response.json({error:'Employee availability records are dated by the school server.'},{status:403});
 if(r.kind==='students'&&r.status==='Graduated'&&old?.status!=='Graduated'){
  const jurisdictionGaps=graduationReadiness(r,proposed).gaps.filter(x=>x.startsWith('NC minimum:')||x.startsWith('Texas program:'));if(jurisdictionGaps.length)return Response.json({error:'Review campus-specific training evidence before graduation: '+jurisdictionGaps.join('; ')},{status:400});
  const missing=graduationReadiness(r,proposed).gaps.filter(x=>x.startsWith('School lesson checkoff:'));
  if(missing.length)return Response.json({error:'Complete the campus-approved lesson checkoffs before recording graduation. Missing: '+missing.slice(0,3).join('; ')+(missing.length>3?' and '+(missing.length-3)+' more':'')},{status:400});
 }
 if(r.kind==='funding-invoices'){
  if(r.ledgerChargeId||old?.ledgerChargeId){
   if(!enterpriseManagers.includes(access.role))return Response.json({error:'Manager required.'},{status:403});
   if(r.ledgerChargeId&&typeof r.ledgerChargeId!=='string')return Response.json({error:'Invalid charge.'},{status:400});
   const charge=r.ledgerChargeId&&await db.prepare('SELECT id,student,campus,status,amount_cents FROM billing_charges WHERE owner=? AND campus=? AND student=? AND id=?').bind(access.scope,r.campusId,r.studentId,r.ledgerChargeId).first();
   const problem=chargeLinkIssue(r,old,proposed,charge,true);
   if(problem)return Response.json({error:problem},{status:400});
  }
  if(r.sponsorshipId&&!canRead(access.role,'sponsorships'))return Response.json({error:'Funding access required.'},{status:403});
  const issue=invoiceIssue(r,proposed)||linkedInvoiceIssue(r,old,current,proposed,today());if(issue)return Response.json({error:issue},{status:400});
  if(r.status!=='Draft'&&!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only school management may approve or mark a funding invoice as issued.'},{status:403});
  if(old&&old.status!=='Draft')return Response.json({error:'Approved or issued funding invoices cannot be rewritten. Issue a separate credit or corrected invoice.'},{status:403});
 }
 if(r.kind==='daily-lesson-reviews'){
  const issue=validateDailyReview(r,proposed,today());if(issue)return Response.json({error:issue},{status:400});
  if(old)return Response.json({error:'Daily instructor reviews are immutable; create a correction referencing the original review.'},{status:403});
  if(['recordedBy','recordedAt','approvedBy','approvedAt'].some(k=>r[k]!=null))return Response.json({error:'Daily instructor identity and timestamp are issued by the server.'},{status:403});
 }
 if(old&&r.kind==='unit-evidence')return Response.json({error:'Signed lesson checkoffs cannot be overwritten. Add a correction linked to the earlier entry.'},{status:403});
 if(r.kind==='unit-evidence'&&['recordedBy','recordedAt','reviewedBy','reviewedAt'].some(k=>r[k]!==undefined))return Response.json({error:'Lesson reviewer and date are recorded by the school server.'},{status:403});
 if(old&&r.kind==='curriculum-units'){
  if(['Approved','Retired'].includes(old.status)&&!(old.status==='Approved'&&r.status==='Retired'&&['status','revision','retiredAt','retiredBy'].every(k=>true)&&Object.keys({...old,...r}).every(k=>['status','revision','retiredAt','retiredBy'].includes(k)||JSON.stringify(r[k])===JSON.stringify(old[k]))))return Response.json({error:'Approved curriculum versions cannot be rewritten. Retire this version and create a new one.'},{status:403});
  if(old.status==='Draft'&&r.status==='Retired')return Response.json({error:'Only approved lessons can be retired.'},{status:403});
  if(old.status==='Retired')return Response.json({error:'Retired curriculum is permanent school history.'},{status:403});
 }
 if(r.kind==='curriculum-units'&&['approvedBy','approvedAt','retiredBy','retiredAt'].some(k=>!old&&r[k]!==undefined))return Response.json({error:'Curriculum approvals are recorded by the school server.'},{status:403});
 if(old&&['safety-incidents','safety-reviews'].includes(r.kind))return Response.json({error:'Original safety reports and management decisions cannot be edited. Add a new management review instead.'},{status:403});
 if(['safety-incidents','safety-reviews'].includes(r.kind)&&r.date>today())return Response.json({error:'Future safety incidents and reviews cannot be recorded as completed.'},{status:400});
 if(['safety-incidents','safety-reviews'].includes(r.kind)&&['reportedBy','reportedAt','reviewedBy','reviewedAt'].some(k=>r[k]!=null))return Response.json({error:'Safety author identity and time are recorded by the server.'},{status:403});
 if(['announcements','closures'].includes(r.kind)){
  if(!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only authorized managers can publish student notices and closures.'},{status:403});
  const school=proposed.find(x=>x.kind==='campuses'&&x.id===r.campusId&&x.status==='Active');
  if(!school)return Response.json({error:'Choose an active campus for this announcement.'},{status:400});
  if(old&&r.campusId!==old.campusId)return Response.json({error:'Create a new notice to move it to another campus.'},{status:409});
  if(old?.status==='Archived'&&r.status!=='Archived')return Response.json({error:'Archived announcements cannot be republished; create a replacement.'},{status:409});
 }
 if(old&&r.kind==='tpr'&&old.status==='Confirmed'&&!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only school management can correct an externally confirmed FMCSA tracking record.'},{status:403});if(old&&r.kind==='tpr'&&old.status==='Confirmed'&&r.status!=='Confirmed'&&(!r.correctionReason||String(r.correctionReason).trim().length<12))return Response.json({error:'Document the reason before changing a previously confirmed external submission.'},{status:400});if(r.kind==='messages'){
  // Sender services alone may create delivery evidence. Staff can create
  // and edit drafts but cannot impersonate a provider or manufacture receipts.
  if(r.status!=='Draft'||old&&old.status!=='Draft')return Response.json({error:'Delivered, accepted and failed message records are created only by the sending service.'},{status:403});
  if(!['Email','SMS'].includes(r.channel)||typeof r.body!=='string'||!r.body.trim()||r.body.length>10000||typeof r.subject!=='string'||r.subject.length>300)return Response.json({error:'Enter a valid draft and message channel.'},{status:400});
  const student=proposed.find(x=>x.id===r.studentId&&['students','leads'].includes(x.kind));
  if(!student||campusOf(student,proposed)!==r.campusId||!campusAllowed(access.role,access.campusIds,student,proposed))return Response.json({error:'Choose an accessible student or lead for this draft.'},{status:403});
  if(['to','providerId','providerStatus','sentAt','deliveredAt'].some(key=>r[key]!=null)||!old&&['actor','createdAt','draftBy'].some(key=>r[key]!=null))return Response.json({error:'Only the sending service may record recipient or delivery evidence.'},{status:403});
  if(old&&['actor','createdAt','draftBy'].some(key=>JSON.stringify(r[key])!==JSON.stringify(old[key])))return Response.json({error:'Original message author and creation time are protected.'},{status:403});
 }
 if(r.kind==='students'&&r.theorySignoff&&JSON.stringify(old?.theorySignoff)!==JSON.stringify(r.theorySignoff)){const profile=classAPolicy(r,proposed);if(profile&&instructionHours(r,'Classroom')<profile.theory)return Response.json({error:'Record '+profile.theory+' classroom hours for the campus-approved Class A requirement before signing theory completion.'},{status:409});}
 if(r.kind==='students'&&r.theorySignoff&&needsTheoryTarget(r)&&
    JSON.stringify(old?.theorySignoff)!==JSON.stringify(r.theorySignoff))
  return Response.json({error:'Confirm the classroom hours goal before signing theory completion.'},{status:409});
 if(r.kind==='students'&&!old&&['Suspended','On hold','Training complete'].includes(r.status))return Response.json({error:'Create the enrollment before recording a management correction.'},{status:409});
 if(r.kind==='students'&&old){
  if(r.status!==old.status&&(['Suspended','On hold','On Hold','Training complete'].some(status=>[old.status,r.status].includes(status))||
   decisionFor(current,old,'Training phase')?.next===old.status)&&!authority(access.role))
   return Response.json({error:'Management must review this status change.'},{status:403});
  if(['Suspended','On hold','Training complete'].includes(r.status)&&r.status!==old.status&&!list.some(x=>x.kind==='management-decisions'&&x.target===r.id&&x.field==='Training phase'))
   return Response.json({error:'Use Management Override → Training phase and record the reason.'},{status:409});
  if(access.role==='Instructor'&&['Withdrawn','Graduated'].includes(old.status)&&r.status!==old.status)
   return Response.json({error:'Instruction cannot reactivate a withdrawn or graduated enrollment.'},{status:403});
  if(old.classId&&r.classId&&old.classId!==r.classId){
   if(!['Campus manager','Regional admin','Owner'].includes(access.role))return Response.json({error:'Management must review a cohort transfer.'},{status:403});
   if(r.startDate!==old.startDate||['sessions','evaluations','assessments'].some(k=>JSON.stringify(r[k]||[])!==JSON.stringify(old[k]||[])))
    return Response.json({error:'Keep enrollment and training history unchanged during transfer. Reconcile attendance separately.'},{status:409});
  }
 }
 if(r.kind==='training-assignments'){
  if(r.trainingGroupId&&r.status==='Confirmed'&&(!old||old.status!=='Planned'&&old.status!=='Confirmed'))return Response.json({error:'Save and review a group draft before publishing.'},{status:409});
  if(old&&old.trainingGroupId!==r.trainingGroupId)return Response.json({error:'A saved lesson cannot change its shared block identity. Cancel and create a new plan.'},{status:409});
  if(old&&r.status==='Confirmed'&&r.trainingGroupId&&['campusId','studentId','employeeId','unitId','date','start','end','phase','supplemental','lessonObjective','routeName'].some(k=>r[k]!==old[k]))return Response.json({error:'Save changed group drafts before publishing.'},{status:409});
  if(!old&&r.status==='Cancelled')return Response.json({error:'Only an existing scheduled lesson may be cancelled.'},{status:403});
  if(old&&r.replacesId!==old.replacesId)return Response.json({error:'The original replacement link is immutable.'},{status:403});
  if(old&&['Completed','Cancelled'].includes(old.status))return Response.json({error:'Completed and cancelled lessons are permanent school history. Record a new plan instead of rewriting the original.'},{status:403});
  if(r.status==='Completed'&&(!old||old.status!=='Confirmed'))return Response.json({error:'Only a previously confirmed lesson can be completed after attendance and truck checks are recorded.'},{status:403});
  if(old&&old.status==='Confirmed'&&['campusId','studentId','employeeId','unitId','date','start','end','phase'].some(key=>JSON.stringify(old[key])!==JSON.stringify(r[key])))return Response.json({error:'A confirmed lesson cannot change student, instructor, truck or time. Cancel it and create a new one.'},{status:403});
 }
 if(old&&r.kind==='vehicle-checks')return Response.json({error:'Safety inspections and defect clearances are permanent evidence. Add a new record instead of changing an earlier one.'},{status:403});if(!campusAllowed(access.role,access.campusIds,r,[...current,...list])||(old&&!campusAllowed(access.role,access.campusIds,old,current)))return Response.json({error:'This record is outside your campus access.'},{status:403});if(access.role==='Instructor'&&r.kind==='students'){if(!old)return Response.json({error:'Instructors cannot create enrollment records.'},{status:403});if(r.status!==old.status&&!['Classroom','Yard','Road'].includes(r.status))return Response.json({error:'Instructors can only change classroom, yard or road location.'},{status:403});r={...old,status:r.status,sessions:r.sessions||old.sessions,evaluations:r.evaluations||old.evaluations,assessments:r.assessments||old.assessments,theorySignoff:r.theorySignoff,revision:r.revision};}if(old&&(old.revision!==r.revision||old.kind!==r.kind))return Response.json({error:'This record changed. Reload before saving.'},{status:409});if(!old){const collision=await db.prepare('SELECT id FROM records WHERE id = ?').bind(r.id).first();if(collision)return Response.json({error:'Record ID is already in use'},{status:409});}if(old&&['Enrollment specialist','Admin assistant'].includes(access.role)&&r.kind==='students'&&(['sessions','evaluations','assessments'].some(k=>JSON.stringify(old[k]||[])!==JSON.stringify(r[k]||[]))||JSON.stringify(old.theorySignoff)!==JSON.stringify(r.theorySignoff)))return Response.json({error:'Training evaluations require an instructor or campus manager.'},{status:403});if(old&&r.kind==='students'&&['Enrollment specialist','Admin assistant'].includes(access.role)){
  const hidden=['ssn','ssnLast4','drugScreen','dob','medical','medicalQualification','licenseNumber','clpNumber','driverRecordDate'];
  for(const field of hidden)if(r[field]!==undefined&&JSON.stringify(r[field])!==JSON.stringify(old[field]))return Response.json({error:'Restricted student details require campus management access.'},{status:403});
  const restrictedDocs=(old.documents||[]).filter((d:any)=>restrictedCategories.includes(d.category));
  if((r.documents||[]).some((d:any)=>restrictedDocs.some((hiddenDoc:any)=>hiddenDoc.key===d.key)))return Response.json({error:'Restricted student files are not editable in this role.'},{status:403});
  r={...r,documents:[...(r.documents||[]),...restrictedDocs]};
  for(const field of hidden)if(old[field]!==undefined)r[field]=old[field];
 }
 if(old){const p=preserveHistory(old,r)||preserveGrowth(old,r);if(p)return Response.json({error:p},{status:400});}
 for(const field of ['agencyId','classId','studentId','personId','leadId','unitId','partnerId','sponsorId','eventId','preferredClassId','sourceReferral','referralId','employeeId','staffId']){if(r[field]){const linked=proposed.find(x=>x.id===r[field]);if(linked&&!campusAllowed(access.role,access.campusIds,linked,proposed))return Response.json({error:'Linked record is outside your campus access.'},{status:403});}}if(r.kind==='students'&&r.classId&&r.campusId){const cls=proposed.find(x=>x.id===r.classId);if(cls&&campusOf(cls,proposed)!==r.campusId)return Response.json({error:'Student campus must match the assigned class campus.'},{status:400});}
 if(r.kind==='messages'&&!['Draft'].includes(r.status))return Response.json({error:'Use the communications send action to record provider status.'},{status:400});if(r.kind==='staff'&&r.accessRole&&!['School owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant','Front desk','Instructor'].includes(r.accessRole))return Response.json({error:'Invalid school access role.'},{status:400});if(old&&['leads','students'].includes(r.kind)&&['emailOptOut','smsOptOut'].some(k=>old[k]===true&&r[k]!==true))return Response.json({error:'Communication opt-outs cannot be cleared without documenting a new permission.'},{status:403});
 if(r.kind==='leads'&&r.eventIntake===true){
  const event=proposed.find(x=>x.id===r.eventId&&x.kind==='appointments'&&x.outreachEvent===true&&x.type==='Recruiting event');
  if(!event||event.campusId!==r.campusId||!campusAllowed(access.role,access.campusIds,event,proposed))return Response.json({error:'Choose a saved recruiting event in your assigned campus.'},{status:400});
  if(!old){
   if(r.status!=='New inquiry')return Response.json({error:'New event inquiries must start in New inquiry status.'},{status:400});
   const normalizePhone=(v:any)=>String(v||'').replace(/\D/g,'');
   const email=String(r.email||'').trim().toLowerCase(),phone=normalizePhone(r.phone);
   const duplicate=current.some(x=>['leads','students'].includes(x.kind)&&campusOf(x,current)===r.campusId&&((email&&String(x.email||'').trim().toLowerCase()===email)||(phone.length>=10&&normalizePhone(x.phone)===phone)));
   if(duplicate)return Response.json({error:'Possible existing campus lead. Ask admissions to review before creating another entry.'},{status:409});
   r={...r,consentRecordedAt:now,consentRecordedBy:access.user.email,source:event.name,owner:r.owner||event.owner||'Admissions',emailOptOut:false,smsOptOut:false};
  }
 }
if(r.kind==='safety-incidents'&&r.unitId){
  const truck=proposed.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===r.campusId);
  if(!truck)return Response.json({error:'Any vehicle reference must belong to the reported campus.'},{status:400});
 }
 if(r.kind==='safety-reviews'){
  const reported=current.find(x=>x.kind==='safety-incidents'&&x.id===r.incidentId&&x.campusId===r.campusId);
  if(!reported)return Response.json({error:'Select an existing incident in the same campus.'},{status:400});
  if(r.date<reported.date)return Response.json({error:'A management review cannot be dated before its incident.'},{status:400});
  const previous=current.filter(x=>x.kind==='safety-reviews'&&x.incidentId===r.incidentId).sort(latestReviewFirst)[0];
  if(list.filter(x=>x.kind==='safety-reviews'&&x.incidentId===r.incidentId).length>1)return Response.json({error:'Submit one decision per incident at a time.'},{status:409});
  r.reviewSequence=(previous?.reviewSequence||0)+1;
  if(previous?.status==='Resolved'&&r.status!=='Reopened')return Response.json({error:'Reopen a resolved case through a documented Reopened review before adding another decision.'},{status:409});
 }
 if(r.kind==='staff-credentials'){
  const employee=proposed.find(x=>x.kind==='staff'&&x.id===r.staffId);
  if(!employee||!['Active','Pending credential'].includes(employee.status)||!employee.campusIds?.includes(r.campusId))return Response.json({error:'Select an active or credential-pending employee assigned to this campus.'},{status:400});
  if(!campusAllowed(access.role,access.campusIds,employee,proposed)||!access.campusIds.includes(r.campusId)&&access.role!=='Owner')return Response.json({error:'Employee credential is outside your campus.'},{status:403});
  if(proposed.some(x=>x.kind==='staff-credentials'&&x.id!==r.id&&x.staffId===r.staffId&&x.campusId===r.campusId&&x.credentialType===r.credentialType))return Response.json({error:'An employee already has a recorded review for this credential at this campus. Update it instead.'},{status:409});
  if(old&&['campusId','staffId','credentialType'].some(k=>JSON.stringify(old[k])!==JSON.stringify(r[k])))return Response.json({error:'The employee, campus and credential type cannot change after the first entry.'},{status:403});
  if(old?.status==='Source reviewed'&&['status','reviewDate','sourceReference','expiresAt','nextCheck','notes'].some(k=>JSON.stringify(old[k])!==JSON.stringify(r[k]))&&String(r.correctionReason||'').trim().length<12)return Response.json({error:'Explain any change to a previously reviewed credential.'},{status:400});
  if(r.status==='Source reviewed'){
   if(r.expiresAt&&r.expiresAt<today())return Response.json({error:'Do not mark an expired credential as valid.'},{status:400});
   r={...r,reviewedBy:old?.status==='Source reviewed'?old.reviewedBy:access.user.email,reviewedAt:old?.status==='Source reviewed'?old.reviewedAt:now};
  }else r={...r,reviewedBy:old?.reviewedBy,reviewedAt:old?.reviewedAt};
 }
 if(r.kind==='launch-acceptance'){
  if(access.role!=='Owner')return Response.json({error:'Only the school owner may record launch acceptance evidence.'},{status:403});
  if(r.campusId!=='__school__'&&!proposed.some(x=>x.kind==='campuses'&&x.id===r.campusId&&x.status==='Active'))return Response.json({error:'Choose an active school campus.'},{status:400});
  if(proposed.some(x=>x.kind==='launch-acceptance'&&x.id!==r.id&&x.area===r.area&&x.campusId===r.campusId))return Response.json({error:'A school launch review for that item already exists. Update it instead.'},{status:409});
  if(old&&old.kind!=='launch-acceptance')return Response.json({error:'Cannot change the original record type.'},{status:403});
  if(old&&(old.area!==r.area||old.campusId!==r.campusId))return Response.json({error:'The original school check and campus cannot be changed.'},{status:403});
  if((!old&&r.reviewedBy!==undefined)||(!old&&r.reviewedAt!==undefined)||(old&&(r.reviewedBy!==old.reviewedBy||r.reviewedAt!==old.reviewedAt)))return Response.json({error:'The school server records approval identity and time.'},{status:403});
  if(old?.status==='Evidence reviewed'&&['status','sourceReference','sourceCheckedOn','secondCustodian','notes'].some(k=>JSON.stringify(r[k])!==JSON.stringify(old[k]))&&String(r.correctionReason||'').trim().length<12)return Response.json({error:'Explain the reason before changing an accepted evidence item.'},{status:400});
  if(r.status==='Evidence reviewed'){
    if(r.sourceCheckedOn>today())return Response.json({error:'Evidence cannot be reviewed in the future.'},{status:400});
    if(!old||old.status!=='Evidence reviewed')r={...r,reviewedBy:access.user.email,reviewedAt:now};
    else r={...r,reviewedBy:old.reviewedBy,reviewedAt:old.reviewedAt};
  }else if(old)r={...r,reviewedBy:old.reviewedBy,reviewedAt:old.reviewedAt};
 }
 if(r.kind==='campus-readiness'){
  const campus=proposed.find(x=>x.kind==='campuses'&&x.id===r.campusId&&x.status==='Active');
  if(!campus||!campusAllowed(access.role,access.campusIds,campus,proposed))return Response.json({error:'Choose an active campus that you manage.'},{status:403});
  if(proposed.some(x=>x.kind==='campus-readiness'&&x.id!==r.id&&x.campusId===r.campusId&&x.area===r.area))return Response.json({error:'An existing readiness check for this campus and section must be updated instead.'},{status:409});
  if(old&&['campusId','area'].some(k=>old[k]!==r[k]))return Response.json({error:'Readiness check campus and section cannot be changed after creation.'},{status:403});
  if(old?.status==='Manager reviewed'&&['status','sourceReference','sourceCheckedOn','reviewDue','notes'].some(k=>JSON.stringify(old[k])!==JSON.stringify(r[k]))&&String(r.correctionReason||'').trim().length<12)return Response.json({error:'Explain changes to an already reviewed school readiness item.'},{status:400});
  if(r.status==='Manager reviewed'){
   if(!['Owner','Regional admin','Campus manager'].includes(access.role))return Response.json({error:'Only authorized management can review a campus readiness item.'},{status:403});
   r={...r,reviewedBy:old?.status==='Manager reviewed'?old.reviewedBy:access.user.email,reviewedAt:old?.status==='Manager reviewed'?old.reviewedAt:now};
  }else r={...r,reviewedBy:old?.reviewedBy,reviewedAt:old?.reviewedAt};
 }
 if(r.kind==='sponsorships'){
  const student=proposed.find(x=>x.kind==='students'&&x.id===r.studentId);
  const agency=proposed.find(x=>['partners','funding'].includes(x.kind)&&x.id===r.agencyId);
  if(!student||student.campusId!==r.campusId||!campusAllowed(access.role,access.campusIds,student,proposed))return Response.json({error:'Funding must match a student and authorized campus.'},{status:400});
  if(!agency||campusOf(agency,proposed)!==r.campusId)return Response.json({error:'Select a real funding partner at this campus.'},{status:400});
  if(old?.status==='Authorized'&&!['Owner','Campus manager'].includes(access.role))return Response.json({error:'A documented sponsorship can only be changed by school management.'},{status:403});
  if(old?.status==='Authorized'&&['studentId','campusId','agencyId','authorizedAmount','authorizationNumber','authorizationDocumentKey','startDate','endDate','expiresAt','status'].some(key=>JSON.stringify(old[key])!==JSON.stringify(r[key]))&&String(r.correctionReason||'').trim().length<12)return Response.json({error:'Explain any correction to a previously approved funding record.'},{status:400});
  if(r.status==='Authorized'){
   if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Only school management can confirm a written funding authorization.'},{status:403});
   if(r.expiresAt&&r.expiresAt<today())return Response.json({error:'Expired funding authorization cannot be approved.'},{status:400});
   if(!(student.documents||[]).some((d:any)=>d.key===r.authorizationDocumentKey&&d.category==='Funding authorization'&&d.verified===true))return Response.json({error:'The sponsoring agency’s authorization must be uploaded and reviewed by campus management first.'},{status:403});
   const metadata:any=await db.prepare("SELECT key FROM school_files WHERE key=? AND owner=? AND student=? AND category='Funding authorization'").bind(r.authorizationDocumentKey,access.scope,student.id).first();
   if(!metadata)return Response.json({error:'The original funding authorization is not in this student’s protected files.'},{status:403});
   if(old?.status!=='Authorized'){r={...r,reviewedBy:access.user.email,reviewedAt:now};}
   else r={...r,reviewedBy:old.reviewedBy,reviewedAt:old.reviewedAt};
  }else{r={...r,reviewedBy:old?.reviewedBy,reviewedAt:old?.reviewedAt};}
  const conflicts=proposed.filter(x=>x.kind==='sponsorships'&&x.id!==r.id&&x.studentId===r.studentId&&x.agencyId===r.agencyId&&['Authorized','Awaiting authorization'].includes(x.status)&&['Authorized','Awaiting authorization'].includes(r.status));
  if(conflicts.length)return Response.json({error:'Another active funding request for this student and sponsor is already recorded. Review it before opening another.'},{status:409});
 }
if(r.kind==='employment-offers'){
  if(r.agencyReviewStage==='Accepted by WIOA'){
   if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Only campus management can record an agency-confirmed conditional letter acceptance.'},{status:403});
   if(!r.studentContactConsent)return Response.json({error:'Confirm the student authorized recruiter contact before claiming WIOA acceptance.'},{status:400});
   if(!r.agencyReviewNotes||String(r.agencyReviewNotes).trim().length<10)return Response.json({error:'Record the agency decision and source before marking a letter accepted.'},{status:400});
   r={...r,agencyReviewedBy:old?.agencyReviewStage==='Accepted by WIOA'?old.agencyReviewedBy:access.user.email,agencyReviewedAt:old?.agencyReviewStage==='Accepted by WIOA'?old.agencyReviewedAt:now};
  }else{
   if(old?.agencyReviewStage==='Accepted by WIOA'&&r.agencyReviewStage!==old.agencyReviewStage){
    if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Only school management may correct a previously recorded WIOA decision.'},{status:403});
    if(!r.agencyReviewNotes||String(r.agencyReviewNotes).trim().length<12)return Response.json({error:'Document the agency decision correction.'},{status:400});
   }
   r={...r,agencyReviewedBy:old?.agencyReviewedBy,agencyReviewedAt:old?.agencyReviewedAt};
  }
  const student=proposed.find(x=>x.kind==='students'&&x.id===r.studentId);
  if(!student||student.campusId!==r.campusId||!campusAllowed(access.role,access.campusIds,student,proposed))return Response.json({error:'Offer must refer to an enrolled student in your campus.'},{status:400});
  if(r.partnerId){const p=proposed.find(x=>x.kind==='partners'&&x.id===r.partnerId);if(!p||campusOf(p,proposed)!==r.campusId)return Response.json({error:'Employer partner must belong to the same campus.'},{status:400});}
  if(r.status==='Verified contingent'){
   if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Only school management can approve employer-issued offer letters.'},{status:403});
   if(!r.letterDate||r.expiryDate&&r.expiryDate<today())return Response.json({error:'Enter the employer letter date and confirm it is not expired.'},{status:400});
   const proof=(student.documents||[]).find((d:any)=>d.key===r.letterDocumentKey&&d.category==='Conditional employment offer'&&d.verified===true);
   const meta:any=await db.prepare("SELECT key FROM school_files WHERE key=? AND owner=? AND student=? AND category='Conditional employment offer'").bind(r.letterDocumentKey,access.scope,student.id).first();
   if(!proof||!meta)return Response.json({error:'Upload and verify the original employer letter in this student’s restricted files before approval.'},{status:403});
   r={...r,reviewedBy:old?.status==='Verified contingent'?old.reviewedBy:access.user.email,reviewedAt:old?.status==='Verified contingent'?old.reviewedAt:now};
  }else{r={...r,reviewedBy:old?.reviewedBy,reviewedAt:old?.reviewedAt};}
 }
if(r.kind==='students'){
  if((r.sessions?.length||0)>(old?.sessions?.length||0)){
   const closureIssue=closureTrainingEntryProblem(r,old,proposed);if(closureIssue)return Response.json({error:closureIssue},{status:409});
   if(!posting&&r.sessions.slice(old?.sessions?.length||0).some((x:any)=>x.watchId||String(x.id).startsWith('watch:')))return Response.json({error:'Use the verified Digital Log transfer.'},{status:403});
   if(!trainingWriter(access.role))return Response.json({error:'Attendance requires instructional write access.'},{status:403});
   const additions=r.sessions.slice(old?.sessions?.length||0);
   const historical=additions.filter((x:any)=>x.historicalAllocation);
   if(historical.length){
    if(!authority(access.role)||!old||old.campusId!==r.campusId||historical.some((x:any)=>x.correctionOf||!x.managementConfirmed))return Response.json({error:'Management must confirm the documented historical entries.'},{status:403});
    try{
     const replacement=historical[0].historicalReplacementOf;
     let canonical:any[];
     if(replacement){
      if(additions.length!==historical.length+1||additions[0].attendance!=='Voided'||additions[0].correctionOf!==replacement||historical.some((x:any)=>x.historicalReplacementOf!==replacement))throw Error('Submit one original-entry void and its replacement segments.');
      canonical=historicalSplitCorrection(old,current,replacement,historical.map((x:any)=>({...x,source:x.reconciliationSource})));
     }else if(historical.every((x:any)=>x.dailyActivity===true)){
      if(additions.length!==historical.length||historical.some((x:any)=>x.date!==historical[0].date))throw Error('Submit one day of reviewed checked-in activity.');
      canonical=checkedInDailyActivities(old,current,historical[0].date,historical.map((x:any)=>({...x,source:x.reconciliationSource})),now);
     }else{
      if(additions.length!==1)throw Error('Submit a single reviewed allocation.');
      canonical=[historicalEntry(old,current,{...historical[0],source:historical[0].reconciliationSource})];
     }
     for(const entry of historical.filter(x=>String(x.id).startsWith('draft-entry:'))){
      const draft=current.find(x=>x.id===String(entry.id).slice('draft-entry:'.length)&&x.kind===historicalDraftKind&&x.studentId===r.id&&x.campusId===r.campusId);
      if(!draft||old.sessions?.some((x:any)=>x.id===entry.id)||historical.length!==1)throw Error('Choose an unposted evidence draft for this student.');
      const expected=historicalEntry(old,current,draft.input);
      for(const key of ['date','phase','skill','employeeId','unitId','start','end','breakMinutes','hours','reconciliationSource','historicalReplacementOf','nightDrivingEvidence','nightDrivingHours'])if((expected[key]??null)!==(entry[key]??null))throw Error('Evidence draft changed. Save and review a new draft before posting.');
     }
     for(let i=0;i<additions.length;i++){const x=additions[i],originalId=x.id;for(const key of Object.keys(x))delete x[key];Object.assign(x,canonical[i],{id:originalId,createdAt:now,approvedBy:access.employeeId||access.user.userId,...(canonical[i].historicalAllocation?{managementConfirmed:true}:{})});}
    }catch(e:any){return Response.json({error:e.message},{status:409})}
   }
   for(const x of additions){
    if((x.historicalReplacementOf||x.dailyActivity)&&!x.historicalAllocation)return Response.json({error:'Use the reviewed historical correction workflow.'},{status:403});
    if(x.mode==='Student driving'&&x.studentOperatedVehicle&&x.attendance!=='Voided'){
     const conflicts=intervalIssues(r,x,proposed,x.source===roadGroupSource?roadStudents.map(s=>s.id):[]).filter(problem=>['Vehicle already in use','Instructor driving conflict','Reserved instructor or vehicle'].includes(problem));
     if(conflicts.length)return Response.json({error:conflicts.join(', ')},{status:409});
    }
   }
   const zone=campusTimeZone(current.find(c=>c.kind==='campuses'&&c.id===r.campusId));
   const issue=historicalCeilingIssue(r,old,current)||attendanceChangeProblem(r,old,zone?new Date().toLocaleDateString('en-CA',{timeZone:zone}):today());
   if(issue)return Response.json({error:issue},{status:409});
  }
  for(const session of (r.sessions||[]).slice(old?.sessions?.length||0)){if(['Present','Late','Left early'].includes(session.attendance)&&Number(session.hours)>0){const hold=transferHold(proposed,r.id,session.phase,session.date);if(hold)return Response.json({error:hold},{status:409});}}
  // Portal missing-file requests are created exclusively by the audited
  // /api/student/requests management workflow, never by a generic record edit.
  if(JSON.stringify(r.documentRequests||[])!==JSON.stringify(old?.documentRequests||[]))
   return Response.json({error:'Student document requests must be issued through the audited campus document center.'},{status:403});
  const savedDocuments=old?.documents||[];
  for(const document of r.documents||[]){
   if(!document||typeof document.key!=='string')return Response.json({error:'Student files must be uploaded before being attached.'},{status:400});
   const existing=savedDocuments.find((d:any)=>d.key===document.key);
   const restricted=restrictedCategories.includes(document.category);
   if(restricted&&!['Owner','Campus manager'].includes(access.role)&&(!existing||JSON.stringify(existing)!==JSON.stringify(document)))return Response.json({error:'Restricted evidence review requires campus management access.'},{status:403});
   if(!existing){
    const meta:any=await db.prepare('SELECT category FROM school_files WHERE key=? AND owner=? AND student=?').bind(document.key,access.scope,r.id).first();
    if(!meta||meta.category!==document.category)return Response.json({error:'Uploaded document does not belong to this student or category.'},{status:400});
   }else if(existing.category!==document.category)return Response.json({error:'Uploaded document categories cannot be changed.'},{status:400});
  }
 }
 if(['students','leads'].includes(r.kind)&&r.smsConsent===true&&!old?.smsConsent&&(!r.consentNote||String(r.consentNote).trim().length<12)&&r.eventIntake!==true)return Response.json({error:'Record where and how the student expressly agreed to school text messages (at least 12 characters).'}, {status:400});
 if(['curriculum-units','unit-evidence'].includes(r.kind)){
   const issue=validateLessonLinks(r,r.kind==='unit-evidence'?current:proposed,access.role,today());
   if(issue)return Response.json({error:issue.error},{status:issue.status});
   if(r.kind==='curriculum-units'){
    if(r.status==='Approved'&&old?.status!=='Approved')r={...r,approvedBy:access.user.email,approvedAt:now};
    if(r.status==='Retired'&&old?.status==='Approved')r={...r,approvedBy:old.approvedBy,approvedAt:old.approvedAt,retiredBy:access.user.email,retiredAt:now};
   }
  }
 let next= r.kind==='students'&&!(body.studentEdit&&authority(access.role))&&!r.sessions?.slice(old?.sessions?.length||0).some((x:any)=>x.historicalAllocation)?promoteEligibleStudent({...r},now,access.user.email,decisionFor(proposed,r,'Training phase')?.next):{...r};if(next.kind==='school-knowledge'){const oldPolicy=current.find(x=>x.id===next.id);const hasRevision=oldPolicy&&['name','body','externalUrl','status','documentVersion','audience','category','effectiveDate','reviewDate','ackRequired'].some(k=>JSON.stringify(oldPolicy[k]??null)!==JSON.stringify(next[k]??null));next={...next,history:hasRevision?[...(oldPolicy.history||[]),{version:oldPolicy.documentVersion,status:oldPolicy.status,body:oldPolicy.body,updatedAt:oldPolicy.updatedAt||now,updatedBy:oldPolicy.updatedBy||'School management'}].slice(-60):oldPolicy?.history||[],updatedAt:now,updatedBy:access.user.email,approvedBy:next.status==='Published'?access.user.email:next.approvedBy,approvedAt:next.status==='Published'?now:next.approvedAt};}if(next.kind==='shifts'&&next.status==='Cancelled'){next.cancelledBy=access.user.email;next.cancelledAt=now;}if(next.kind==='staff-unavailability'){next.recordedBy=access.user.email;next.recordedAt=now;}if(next.kind==='unit-evidence'){next.recordedBy=access.user.email;next.recordedAt=now;}if(next.kind==='daily-lesson-reviews'){next.recordedBy=access.user.email;next.recordedAt=now;}if(next.kind==='safety-incidents'){next.reportedBy=access.user.email;next.reportedAt=now;}if(next.kind==='safety-reviews'){next.reviewedBy=access.user.email;next.reviewedAt=now;}if(next.kind==='training-assignments'&&next.status==='Completed'){next.completedBy=access.user.email;next.completedAt=now;}if(['students','leads'].includes(next.kind)&&['smsConsent','emailConsent','smsOptOut','emailOptOut'].some(field=>next[field]!==old?.[field])){
  next.consentRecordedAt=old?.consentRecordedAt||now;
  next.consentRecordedBy=old?.consentRecordedBy||access.user.email;
  if(old){next.contactPreferencesUpdatedAt=now;next.contactPreferencesUpdatedBy=access.user.email;}
  if(next.smsConsent===true&&!old?.smsConsent){next.smsConsentAt=now;next.smsConsentSource=String(next.consentNote||next.source||'Event lead consent obtained').slice(0,200);}
 }
 if(next.kind==='messages'&&!old){next.createdAt=now;next.draftBy=access.user.email;}if(next.kind==='tpr'){const sensitive=next.status==='Confirmed'||next.status==='Submitted externally';next.reviewedBy=sensitive?access.user.email:old?.reviewedBy;next.reviewedAt=sensitive?now:old?.reviewedAt;}if(next.kind==='vehicle-checks'){next.checkedBy=access.user.email;next.checkedAt=now;if(next.status==='Cleared'){next.clearedBy=access.user.email;next.clearedAt=now;}}if(next.kind==='appointments'&&next.outreachEvent)next.campusId=campusOf(next,proposed);if(next.kind==='partners'&&next.touchpoints)next.touchpoints=next.touchpoints.map((t:any,i:number)=>i<(old?.touchpoints?.length||0)?t:{...t,actor:access.user.email,recordedAt:now});for(const key of ['sessions','evaluations','assessments'])if(next[key])next[key]=next[key].map((entry:any,i:number)=>i<(old?.[key]?.length||0)?entry:{...entry,actor:access.user.email,recordedAt:now});if(next.theorySignoff&&JSON.stringify(next.theorySignoff)!==JSON.stringify(old?.theorySignoff))next.theorySignoff={...next.theorySignoff,actor:access.user.email,at:now};if(next.kind==='students'){for(const a of (next.assessments||[]).slice(old?.assessments?.length||0)){if(a.assessmentId){const q=current.find(x=>x.id===a.assessmentId&&x.kind==='quizzes');if(!q?.questions?.length||JSON.stringify(a.questionSnapshot)!==JSON.stringify(q.questions))return Response.json({error:'Assessment version changed. Reload the question set.'},{status:409});const total=q.questions.length,correct=q.questions.filter((v:any)=>a.answers?.[v.id]===String(v.correct)).length;if(q.questions.some((v:any)=>!Object.hasOwn(a.answers||{},v.id))||a.total!==total||a.correct!==correct||a.type!==q.type||a.name!==q.name)return Response.json({error:'Assessment answers and grade do not match the saved question set.'},{status:400});}}}updates.push(next);updates.push(...trainingFollowUps(old,next,today(),()=>crypto.randomUUID()));
 }
 for(const arrival of updates.filter(x=>x.kind==='enterprise-work'&&x.workType==='Visitor check-in'&&x.hostId&&x.status==='Open'&&!current.some(y=>y.id===x.id))){
  const id='arrival-'+arrival.id;
  if(id.length>100||[...current,...updates].some(x=>x.id===id))return Response.json({error:'Duplicate arrival task.'},{status:409});
  updates.push({id,kind:'tasks',name:'Visitor arrival at the campus front desk',status:'Open',assignedTo:arrival.hostId,priority:'High',campusId:arrival.campusId,due:arrival.due});
 }
 for(const item of updates.filter(x=>x.kind==='enterprise-work'&&x.status==='In review'&&x.workType!=='Workflow rule'&&['research','registrar','automation'].includes(x.section)&&enterpriseManagers.includes(access.role))){
  const taskId='ent-task:'+item.id;
  if(!current.some(x=>x.id===taskId)&&!updates.some(x=>x.id===taskId))updates.push({id:taskId,kind:'tasks',name:'Review '+item.section+' work item — '+item.id.slice(0,8),status:'Open',campusId:item.campusId,owner:'Campus manager',due:item.due||today(),priority:'Normal'});
 }
 const merged=()=>[...current.filter(r=>!updates.some(x=>x.id===r.id)),...updates];
 for(const r of updates){const assignmentProblem=assignmentIssue(r,merged())||reviewIssue(r,current.find(x=>x.id===r.id),merged(),access.role)||visitIssue(r,current.find(x=>x.id===r.id),merged(),access.role);if(assignmentProblem)return Response.json({error:assignmentProblem},{status:400});const growthProblem=growthLinkProblem(r,merged());if(growthProblem)return Response.json({error:growthProblem},{status:400});if(r.kind==='students'&&r.classId&&!roadStudents.some(s=>s.id===r.id)){const c=merged().find(x=>x.id===r.classId&&x.kind==='classes');if(!c)return Response.json({error:'Selected class does not exist.'},{status:400});if(classRoster(merged(),c.id).length>Number(c.capacity))return Response.json({error:'Class is full. Choose another class or waitlist the application.'},{status:409});if(r.sourceLead&&merged().filter(x=>x.kind==='students'&&x.sourceLead===r.sourceLead).length>1)return Response.json({error:'This lead is already enrolled.'},{status:409});if(!updates.some(x=>x.id===c.id))updates.push({...c});}
 if(r.kind==='classes'&&classRoster(merged(),r.id).length>Number(r.capacity))return Response.json({error:'Class capacity is below its enrolled roster.'},{status:400});
 if(r.kind==='tpr'){
  const student=merged().find(x=>x.kind==='students'&&x.id===r.studentId&&x.campusId===r.campusId);
  const campus=merged().find(x=>x.kind==='campuses'&&x.id===r.campusId);
  if(!student||!campus)return Response.json({error:'TPR worksheet must reference an existing student and matching campus.'},{status:400});
  if(['Submitted externally','Confirmed'].includes(r.status)){
   const transferIssue=transferTprHold(merged(),r.studentId,r.trainingType);if(transferIssue)return Response.json({error:transferIssue},{status:409});
   if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Only school management may attest to an external FMCSA submission.'},{status:403});
   if(r.completionDate>today())return Response.json({error:'Future completion dates cannot be reported as already submitted to FMCSA.'},{status:400});
  }
 }
 if(r.kind==='training-assignments'&&r.replacesId&&!current.some(x=>x.id===r.id)){
  if(r.status!=='Planned')return Response.json({error:'A new replacement starts as Planned and must be reviewed again.'},{status:400});
  const source=current.find(x=>x.kind==='training-assignments'&&x.id===r.replacesId);
  const nowSource=merged().find(x=>x.id===r.replacesId);
  if(!source||!['Planned','Confirmed'].includes(source.status)||!nowSource||nowSource.status!=='Cancelled'||!updates.some(x=>x.id===source.id&&x.status==='Cancelled'))return Response.json({error:'A replacement must cancel one existing active lesson in the same save.'},{status:409});
  if(source.campusId!==r.campusId||source.studentId!==r.studentId||source.phase!==r.phase)return Response.json({error:'A replacement must keep the same student, campus and training area.'},{status:400});
  if(merged().some(x=>x.kind==='training-assignments'&&x.id!==r.id&&x.replacesId===source.id))return Response.json({error:'This lesson already has a recorded replacement.'},{status:409});
 }
 if(r.kind==='training-assignments'||r.kind==='vehicle-checks'){
  const issue=dispatchRecordProblem(r,r.kind==='vehicle-checks'?current:merged(),access.role,today());
  if(issue)return Response.json({error:issue.error},{status:issue.status});
 }
 if(r.kind==='tasks'&&r.operationsCase&&r.staffId){
  if(!['Owner','Campus manager'].includes(access.role))return Response.json({error:'Staff-assigned operations reviews require school management approval.'},{status:403});
  const assignee=merged().find(x=>x.kind==='staff'&&x.id===r.staffId&&x.status==='Active');
  if(!assignee||!assignee.campusIds?.includes(campusOf(r,merged()))||r.owner!==assignee.name)return Response.json({error:'Follow-up task must be assigned to an active staff member with access to that campus.'},{status:400});
 }
 if(r.kind==='staff-unavailability'){const issue=availabilityRecordProblem(r,r.status==='Restored'?current:merged(),today());if(issue)return Response.json({error:issue.error},{status:issue.status});}
 if(r.kind==='shifts'){const employee=merged().find(x=>x.kind==='staff'&&x.id===r.employeeId);if(!employee||employee.status!=='Active'||!employee.campusIds?.includes(r.campusId))return Response.json({error:'Shift employee must be active and assigned to this campus.'},{status:400});if(staffShiftConflicts(r,merged()).length)return Response.json({error:'The employee already has an overlapping shift on this date.'},{status:409});if(['Approved','Completed'].includes(r.status)&&unavailableForLesson(merged(),r.employeeId,r.date,r.start,r.end))return Response.json({error:'An approved staff shift overlaps recorded unavailable time. Review the schedule.'},{status:409});}
 if(r.kind==='appointments'){const clash=appointmentConflict(merged(),r);if(clash)return Response.json({error:'Appointment conflict with '+clash.name},{status:409});}
 if(r.kind==='schedules'&&r.status==='Scheduled'&&r.employeeId&&unavailableForLesson(merged(),r.employeeId,r.date,r.start,r.end))return Response.json({error:'Assigned instructor has unavailable time. Choose another instructor or change the lesson.'},{status:409});
 if(r.kind==='schedules'&&r.status==='Scheduled'){const transferIssue=transferHold(merged(),r.studentId,r.phase||'Road',r.date);if(transferIssue)return Response.json({error:transferIssue},{status:409});const appointmentClash=appointmentConflict(merged(),r);if(appointmentClash)return Response.json({error:'Calendar conflict with '+appointmentClash.name},{status:409});const unit=merged().find(x=>x.id===r.unitId);if(unit&&unit.status!=='Ready')return Response.json({error:'Training vehicle is unavailable.'},{status:409});if(r.unitId&&unresolvedVehicleDefects(merged(),r.unitId).some(d=>d.date<=r.date))return Response.json({error:'A reported truck defect must be cleared before a road/yard schedule is saved.'},{status:409});const modernClash=merged().find(x=>x.kind==='training-assignments'&&x.status!=='Cancelled'&&x.date===r.date&&x.start<r.end&&x.end>r.start&&((r.unitId&&x.unitId===r.unitId)||(r.studentId&&x.studentId===r.studentId)));
 if(modernClash)return Response.json({error:'The assigned student or truck already has a lesson on the Daily Training Plan.'},{status:409});
 const clash=merged().find(x=>x.kind==='schedules'&&x.id!==r.id&&x.status==='Scheduled'&&x.date===r.date&&x.start<r.end&&x.end>r.start&&((x.unitId&&x.unitId===r.unitId)||x.studentId===r.studentId||x.instructor===r.instructor));if(clash)return Response.json({error:'Training schedule conflict with '+clash.name},{status:409});}
 if(r.kind==='leads'&&r.status==='Enrolled'&&!merged().some(x=>x.kind==='students'&&x.id===r.studentId&&x.sourceLead===r.id))return Response.json({error:'Use the enrollment workflow to create and link the student record.'},{status:400});if(r.kind==='enrollments'&&r.status==='Enrolled'){const cls=merged().find(c=>c.id===r.classId&&c.kind==='classes');if(!cls||!['Open for enrollment','In progress'].includes(cls.status))return Response.json({error:'This class is not open for enrollment.'},{status:400});if(['Agency sponsorship','Employer sponsorship'].includes(r.fundingMethod)&&!merged().some(x=>x.kind==='funding'&&x.id===r.sponsorId))return Response.json({error:'Select the funding agency or employer.'},{status:400});if(r.fundingMethod==='Pending authorization')return Response.json({error:'Resolve funding authorization before confirming enrollment.'},{status:400});if(!enrollmentChecks.every(k=>r.checks?.[k]))return Response.json({error:'Complete the enrollment review checklist.'},{status:400});if(Number(r.deposit||0)>Number(r.tuition||0)||Number(r.deposit||0)<0)return Response.json({error:'Deposit cannot exceed tuition.'},{status:400});if(!merged().some(s=>s.kind==='students'&&s.id===r.studentId&&s.classId===r.classId))return Response.json({error:'Enrollment must include its student record and selected class.'},{status:400});}
 }
 // Confirmed closures atomically cancel scheduled instructional blocks.
 // Completed evidence is immutable; DMV bookings stay scheduled and receive
 // a management-review marker instead of an assumed cancellation.
 for(const closure of updates.filter(r=>r.kind==='closures'&&r.status==='Confirmed')){
  const changes=closureScheduleChanges(closure,merged(),access.user.email,now);
  if(changes.length>240)return Response.json({error:'This closure affects more than 240 schedule items. Narrow the dates or ask an administrator to review the schedule before confirming.'},{status:409});
  for(const changed of changes)if(!updates.some(r=>r.id===changed.id))updates.push(changed);
 }
 for(const r of merged()){const p=growthLinkProblem(r,merged());if(p)return Response.json({error:p},{status:400});}
 for(const contract of updates.filter(r=>r.kind==='contracts'&&r.status==='Completed')){const old=current.find(r=>r.id===contract.id);if(old?.status==='Completed')continue;const s=merged().find(r=>r.id===contract.studentId&&r.kind==='students');if(!s)return Response.json({error:'Contract requires a student record.'},{status:400});const meta:any=await db.prepare('SELECT key FROM school_files WHERE key = ? AND owner = ? AND student = ?').bind(contract.completedFile.key,access.scope,s.id).first();if(!meta)return Response.json({error:'Upload the signed contract into this student’s file first.'},{status:400});const next={...s,documents:[...(s.documents||[]),{...contract.completedFile,category:'Signed contract',name:contract.name+' — signed',verified:true,reviewedAt:now,contractId:contract.id}]};const index=updates.findIndex(r=>r.id===s.id);if(index>=0)updates[index]=next;else updates.push(next);}
 for(const r of updates.filter(r=>r.kind==='tasks'&&r.operationsCase)){
  const linked=merged().find(x=>x.id===(r.studentId||r.personId||r.unitId));if(linked&&campusOf(linked,merged())!==campusOf(r,merged()))return Response.json({error:'Support case campus must match its linked record.'},{status:400});
  if(r.status!=='Complete'&&r.signalKey&&merged().some(x=>x.kind==='tasks'&&x.id!==r.id&&x.status!=='Complete'&&x.signalKey===r.signalKey))return Response.json({error:'An open follow-up already exists for this attention item. Reload and manage that case.'},{status:409});
 }
 const stmts=[db.prepare('INSERT INTO audit (id,owner,record_id,action,at,payload,revision,actor,snapshot) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),access.scope,'__workspace__','Transaction',now,'{}',guardRevision,access.user.email,'{}')];
 // A concurrent correction must abort the entire records batch. Events is NOT NULL.
 if(posting)stmts.push(db.prepare("UPDATE training_watch SET events=CASE WHEN revision=? AND state='Verified' THEN events ELSE NULL END, revision=revision+1 WHERE id=?").bind(posting.revision,posting.id));
 for(const r of updates){const old=current.find(x=>x.id===r.id),rev=old?Number(old.revision)+1:1;r.revision=rev;const snapshot=JSON.stringify(r);stmts.push(db.prepare('INSERT INTO records (id,owner,kind,payload,revision,updated) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated=excluded.updated WHERE records.owner=excluded.owner AND records.revision=?').bind(r.id,access.scope,r.kind,snapshot,rev,now,old?.revision||0));stmts.push(db.prepare('INSERT INTO audit (id,owner,record_id,action,at,payload,revision,actor,snapshot) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),access.scope,r.id,old?'Updated':'Created',now,JSON.stringify({name:r.name,kind:r.kind}),rev,access.user.email,snapshot));}await db.batch(stmts);
 // Every write has the same read-back guarantee, including roster, attendance,
 // approvals, notes and settings. Verify only updated rows (D1 parameter limit).
 for(let i=0;i<updates.length;i+=60){
  const chunk=updates.slice(i,i+60);
  const written=await db.prepare('SELECT id,revision,payload FROM records WHERE owner=? AND id IN ('+chunk.map(()=>'?').join(',')+')').bind(access.scope,...chunk.map(r=>r.id)).all();
  const actualById=new Map(written.results.map((r:any)=>[r.id,r]));
  for(const expected of chunk){
   const actual:any=actualById.get(expected.id);
   if(!actual||actual.revision!==expected.revision||actual.payload!==JSON.stringify(expected))
    return Response.json({error:'The stored revision could not be confirmed. Refresh records before retrying.'},{status:409});
  }
 }
 const after=merged();
 const readable=(r:R,all:R[])=>canRead(access.role,r.kind)&&(r.kind!=='management-decisions'||authority(access.role)||r.field==='School graduation')&&
  (r.kind!=='enterprise-work'||permittedWork(access.role,r,access.employeeId))&&
  (r.kind==='school-knowledge'?canViewSchoolKnowledge(access.role,r)&&(r.campusId==='__school__'||campusAllowed(access.role,access.campusIds,r,all)):campusAllowed(access.role,access.campusIds,r,all));
 // Apply the GET permission model to any data returned after a save; if a
 // previously visible row is no longer visible, remove it from local state.
 const visible=updates.filter(r=>readable(r,after)),removedIds=updates.filter(r=>!readable(r,after)&&current.some(old=>old.id===r.id&&readable(old,current))).map(r=>r.id);
 const receipt=list.map(r=>({id:r.id,revision:updates.find(x=>x.id===r.id)?.revision}));
 if(receipt.some(r=>!Number.isSafeInteger(r.revision)))return Response.json({error:'The requested save could not be confirmed. Refresh before retrying.'},{status:409});
 const roadReceipt=roadStudents.length?{groupId:list[0].sessions.at(-1).roadGroupId,entries:list.map(s=>({studentId:s.id,sessionId:s.sessions.at(-1).id}))}:undefined;
 return Response.json({ok:true,saveReceipt:{entries:receipt},...(roadReceipt?{roadReceipt}:{}),records:visible.map(r=>projectRecord(r,access.role)),removedIds});

 }catch(e:any){if(String(e?.message).includes('active training conflict'))return Response.json({error:'Finish conflicting Academy One activity before starting this yard turn.'},{status:409});console.error('Record save failed',e);if(String(e?.message).includes('UNIQUE'))return Response.json({error:'A record changed during saving. Reload and retry; no partial changes were saved.'},{status:409});return Response.json({error:'Save failed. Your input has been kept.'},{status:503});}
}


