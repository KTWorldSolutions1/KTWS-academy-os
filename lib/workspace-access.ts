import {dutyRestKind} from './duty-grid';
import {paperTrainingKind,paperTrainingRoles} from './paper-training';
import {enterpriseRoles,enterpriseRecordAllowed,enrollmentDocumentCategories,clearanceCategories} from './academy-enterprise';
import {latestEvidence} from './student-documents';
import {identity} from '../server/context';
import {database} from './storage';
import {contactKind} from './campus-training-policy';
import {historicalDraftKind} from './historical-allocation';
import {attendanceAuditKind,auditRoles} from './polischool-audit';
import {outreachKinds} from './outreach';
import {restrictedCategories} from './enterprise';
export async function getWorkspaceAccess(){const user=identity.getStore();if(!user)return null;if(user.userId.startsWith('external-')||user.userId.startsWith('student-'))return null;if(user.userId==='academy-owner')return {user,scope:'academy-owner',role:'Owner',campusIds:[]};const row=await uniqueActiveEmployee(user.email);if(!row)return null;const p=JSON.parse(row.payload);if(p.accessRole==='School owner')return {user,scope:'academy-owner',role:'Owner',campusIds:[]};if(!['Campus manager','Regional admin','Enrollment specialist','Admin assistant','Front desk','Instructor'].includes(p.accessRole))return null;return {user,employeeId:p.id,scope:'academy-owner',role:p.accessRole,campusIds:p.campusIds||[]};}
export function canWrite(role:string,kind:string){if(kind===dutyRestKind)return ['Owner','Campus manager'].includes(role);if(kind===paperTrainingKind)return paperTrainingRoles.includes(role);if(kind===historicalDraftKind)return ['Owner','Campus manager'].includes(role);if(kind==='management-decisions')return ['Owner','Campus manager'].includes(role);if(kind==='academic-review')return ['Owner','Regional admin','Campus manager'].includes(role);if(kind==='enterprise-work')return enterpriseRoles.includes(role);if(outreachKinds.includes(kind))return false;if(kind===attendanceAuditKind||kind===contactKind)return auditRoles.includes(role);if(['rotation-days','rotation-roster-drafts'].includes(kind))return ['Owner','Campus manager'].includes(role);if(kind==='instructional-outbox')return ['Owner','Campus manager'].includes(role);if(kind==='school-transfers')return ['Owner','Regional admin','Campus manager'].includes(role);if(['yard-turns','yard-handoffs','field-crews','student-duty-days'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='weekly-report-setup')return ['Owner','Campus manager'].includes(role);if(kind==='weekly-reports')return ['Owner','Campus manager','Enrollment specialist','Instructor'].includes(role);if(['test-readiness','test-bookings'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='school-knowledge')return ['Owner','Regional admin','Campus manager'].includes(role);if(kind==='launch-acceptance')return role==='Owner';if(kind==='safety-incidents')return ['Campus manager','Instructor','Enrollment specialist','Admin assistant','Front desk'].includes(role)||role==='Owner';if(kind==='safety-reviews')return ['Owner','Campus manager'].includes(role);if(role==='Owner')return true;if(kind==='daily-lesson-reviews')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='funding-invoices')return ['Owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant'].includes(role);if(role==='Regional admin')return !['staff','settings','campuses','templates','launch-acceptance'].includes(kind);if(kind==='curriculum-units')return ['Campus manager','Regional admin'].includes(role);if(kind==='unit-evidence')return ['Campus manager','Instructor'].includes(role);if(['staff','settings','campuses','templates'].includes(kind))return false;if(kind==='shifts'||kind==='staff-unavailability')return ['Campus manager','Admin assistant'].includes(role);if(kind==='training-assignments')return role==='Campus manager';if(kind==='vehicle-checks')return ['Campus manager','Instructor'].includes(role);if(kind==='employment-offers')return ['Campus manager','Enrollment specialist'].includes(role);if(kind==='sponsorships')return ['Campus manager','Enrollment specialist'].includes(role);if(kind==='campus-readiness')return role==='Campus manager';if(kind==='staff-credentials')return role==='Campus manager';if(role==='Campus manager')return true;if(role==='Admin assistant')return !['staff','settings','campuses','templates','launch-acceptance','shifts','staff-unavailability','staff-credentials','safety-reviews'].includes(kind);if(role==='Instructor')return ['students','quizzes','lessons','schedules'].includes(kind);if(role==='Front desk')return ['leads','appointments','tasks'].includes(kind);return ['students','leads','tasks','funding','finance','classes','appointments','enrollments','partners','mous','contracts','messages','tpr','referrals'].includes(kind);}
export function canRead(role:string,kind:string){if(kind===dutyRestKind)return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind===paperTrainingKind)return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind===historicalDraftKind)return ['Owner','Campus manager'].includes(role);if(kind==='management-decisions')return ['Owner','Campus manager','Instructor','Admin assistant','Enrollment specialist','Front desk','Regional admin'].includes(role);if(kind==='academic-review')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='enterprise-work')return enterpriseRoles.includes(role);if(outreachKinds.includes(kind))return false;if(kind===contactKind)return [...auditRoles,'Instructor'].includes(role);if(kind===attendanceAuditKind)return [...auditRoles,'Instructor'].includes(role);if(kind==='rotation-roster-drafts')return ['Owner','Campus manager'].includes(role);if(kind==='rotation-days')return ['Owner','Campus manager','Instructor'].includes(role);if(kind==='instructional-outbox')return ['Owner','Campus manager'].includes(role);if(kind==='campus-briefings')return ['Owner','Regional admin','Campus manager'].includes(role);if(['ceremony-recognition','theory-history'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='school-transfers')return ['Owner','Regional admin','Campus manager'].includes(role);if(['yard-turns','yard-handoffs','field-crews','student-duty-days'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='weekly-report-setup')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='weekly-reports')return ['Owner','Regional admin','Campus manager','Enrollment specialist','Instructor'].includes(role);if(['test-readiness','test-bookings'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='school-knowledge')return ['Owner','Regional admin','Campus manager','Instructor','Enrollment specialist','Admin assistant','Front desk'].includes(role);if(kind==='launch-acceptance')return role==='Owner';if(['curriculum-units','unit-evidence'].includes(kind))return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(['safety-incidents','safety-reviews'].includes(kind))return ['Owner','Regional admin','Campus manager'].includes(role);
 // School configuration and reusable exam answer content never leave management
 // and teaching roles merely because a campus record is otherwise visible.
 if(kind==='daily-lesson-reviews')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='funding-invoices')return ['Owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant'].includes(role);
 if(kind==='settings')return ['Owner','Regional admin','Campus manager'].includes(role);
 if(kind==='quizzes')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);
 if(kind==='templates'&&role==='Instructor')return false;if(kind==='training-assignments'||kind==='vehicle-checks')return ['Owner','Regional admin','Campus manager','Instructor'].includes(role);if(kind==='employment-offers')return ['Owner','Campus manager','Enrollment specialist'].includes(role);if(kind==='sponsorships')return ['Owner','Campus manager','Enrollment specialist'].includes(role);if(kind==='campus-readiness')return ['Owner','Campus manager','Enrollment specialist','Admin assistant'].includes(role);if(kind==='staff-credentials')return ['Owner','Regional admin','Campus manager'].includes(role);if(kind==='shifts'||kind==='staff-unavailability')return ['Owner','Campus manager'].includes(role);if(role==='Instructor')return ['students','courses','quizzes','lessons','schedules','classes','tasks','campuses','fleet','staff','closures'].includes(kind);if(role==='Front desk')return ['students','leads','appointments','classes','tasks','campuses','templates'].includes(kind);return true;}
/** Server-side projection is enforced on API reads, not just hidden in the UI. */
export function projectRecord(r:any,role:string){
 if(r.kind===dutyRestKind&&role==='Instructor'){const {reference,reviewedBy,...safe}=r;return safe;}
 if(r.kind===paperTrainingKind&&role==='Instructor'){const {reference,approvedBy,...safe}=r;return safe;}
 if(r.kind==='management-decisions'&&!['Owner','Campus manager'].includes(role)){
  const {id,kind,target,campusId,field,next}=r;return {id,kind,target,campusId,field,next};
 }
 if(r.kind==='academic-review'&&role==='Instructor'){const {id,campusId,kind,studentId,category,date,status,revision,name}=r;return {id,campusId,kind,studentId,category,date,status,revision,name};}
 if(r.kind==='enterprise-work'&&r.workType==='Correspondence'&&enterpriseRecordAllowed(role,r)&&!['Owner','Regional admin','Campus manager'].includes(role)){
  const {fileKey,...safe}=r;return safe;
 }
 if(r.kind==='enterprise-work'&&!enterpriseRecordAllowed(role,r))return {id:r.id,kind:'enterprise-hidden',name:'Restricted department',status:'Restricted',campusId:r.campusId};
 if(r.kind===attendanceAuditKind&&!auditRoles.includes(role)){const {id,kind,name,campusId,studentId,source,asOf,sourceAttended,sourceOffered,sourceReportedAttended,sourceReportedOffered,auditedAt,status}=r;return {id,kind,name,campusId,studentId,source,asOf,sourceAttended,sourceOffered,sourceReportedAttended,sourceReportedOffered,auditedAt,status};}

 if(r.kind==='rotation-days'&&role==='Instructor'){
  const {id,kind,name,campusId,date,status,fullDay,blocks,coverage,publishedAt,revision}=r;
  return {id,kind,name,campusId,date,status,fullDay,blocks,coverage,publishedAt,revision};
 }
 if(r.kind==='weekly-reports'&&((role==='Instructor'&&r.reportType!=='Lead instructor')||(role==='Enrollment specialist'&&r.reportType!=='Enrollment specialist'))){
  const {id,kind,name,status,campusId,reportType,friday,submittedAt}=r;
  return {id,kind,name,status,campusId,reportType,friday,submittedAt};
 }

 // Roles that may coordinate with staff require directory information, not
 // private credential files, personal contact details or personnel notes.
 if(r.kind==='staff'&&!['Owner','Regional admin','Campus manager'].includes(role)){
  const {id,kind,name,status,revision,accessRole,campusIds,position,department}=r;
  return {id,kind,name,status,revision,accessRole,campusIds,position,department};
 }
 if(r.kind==='tasks'&&r.intelligenceManaged&&!['Owner','Regional admin','Campus manager'].includes(role)){const {id,kind,name,status,revision,campusId,assignedTo,due,priority,intelligenceManaged}=r;return {id,kind,name,status,revision,campusId,assignedTo,due,priority,intelligenceManaged};}
 if(r.kind!=='students')return r;
 if(role==='Front desk'){
  const {id,kind,name,status,revision,campusId,classId,cohort,program,email,phone}=r;
  return {id,kind,name,status,revision,campusId,classId,cohort,program,email,phone};
 }
 if(role==='Instructor'){
  const {id,kind,name,status,revision,campusId,classId,cohort,program,startDate,targetTheory,targetYard,targetRoad,targetRoadDriving,targetRoadObservation,targetNightDriving,targetProgramHours,targetOtherProgramHours,targetTestingHours,targetPlacementHours,sessions,evaluations,assessments,theorySignoff,testResult}=r;
  return {id,kind,name,status,revision,campusId,classId,cohort,program,startDate,targetTheory,targetYard,targetRoad,targetRoadDriving,targetRoadObservation,targetNightDriving,targetProgramHours,targetOtherProgramHours,targetTestingHours,targetPlacementHours,sessions:sessions||[],evaluations:evaluations||[],assessments:assessments||[],theorySignoff,testResult};
 }
 if(!['Owner','Regional admin','Campus manager'].includes(role)){
  const restricted=new Set(restrictedCategories);
  const {ssn,ssnLast4,drugScreen,dob,medical,medicalQualification,licenseNumber,clpNumber,driverRecordDate,...safe}=r;
  return {...safe,documents:(r.documents||[]).filter((d:any)=>!restricted.has(d.category)),...(r.enrollment360Draft?{enrollmentDocumentStatus:Object.fromEntries([...enrollmentDocumentCategories,...clearanceCategories].map(c=>[c,latestEvidence(r,c)?.verified===true?'Verified':latestEvidence(r,c)?.key?'Submitted — review pending':'Missing']))}:{})};
 }
 return r;
}

// A staff sign-in and its invitation must resolve to the same single identity.
export async function uniqueActiveEmployee(email:string){
 // Reserved internal key in the legacy non-null account column. Never used for delivery.
 if(email.startsWith('staff:')&&!email.includes('@')){
  const row=await database().prepare("SELECT id,payload FROM records WHERE owner='academy-owner' AND kind='staff' AND id=? AND json_extract(payload,'$.status')='Active'").bind(email.slice(6)).first() as {id:string,payload:string}|null;
  return row&&JSON.parse(row.payload).accessRole!=='School owner'?row:null;
 }
 if(!email.includes('@'))return null;
 const result=await database().prepare(`SELECT id,payload FROM records
  WHERE owner='academy-owner' AND kind='staff'
   AND lower(trim(json_extract(payload,'$.email')))=?
   AND json_extract(payload,'$.status')='Active' LIMIT 2`).bind(email.trim().toLowerCase()).all();
 if(result.results.length!==1)return null;
 const row=result.results[0] as {id:string;payload:string};
 return JSON.parse(row.payload).email?.toLowerCase()===email.toLowerCase()?row:null;
}


