import {classAPolicy,programContactTotals} from './campus-training-policy.ts';
import {preservedGraduate,type RecordData as R,recordedTrainingHours,instructionHours,latestSkill,skills,theoryState} from './training.ts';
import {drivingTimeSummary} from './attendance.ts';
import {schoolLessonGraduationGaps} from './lesson-checkoffs.ts';
export const docCategories=['Enrollment agreement','Drug screen authorization','Drug screen result','Commercial learner permit','Driver license','Driver record','SSN evidence','Medical qualification evidence','Funding authorization','Signed contract','Information release authorization','Student portal authorization','Conditional employment offer','MOU','Student profile photo','Public school resource','Daily training log','Other'];
export const restrictedCategories=['Funding authorization','Student portal authorization','Commercial learner permit','Driver license','Driver record','SSN evidence','Drug screen result','Drug screen authorization','Medical qualification evidence','Information release authorization','Conditional employment offer','Enrollment agreement','Signed contract','Student profile photo'];
export const programWeeks=[{week:1,title:'Theory & fundamentals',focus:'ELDT theory, quizzes and the theory final',phase:'Classroom'},{week:2,title:'Pre-trip & vehicle inspection',focus:'Inspection routines, vehicle components and study',phase:'Yard'},{week:3,title:'Maneuvers & control',focus:'Straight-line backing, offsets and 90° alley dock',phase:'Yard'},{week:4,title:'Road training',focus:'On-road skills, routes and recorded day/night sessions',phase:'Road'},{week:5,title:'Testing week',focus:'Skills testing, results, retesting if needed and graduation evidence review',phase:'Combined'}];
export function campusOf(r:R,all:R[]):string{if(r.kind==='campuses')return r.id;if(r.campusId)return r.campusId;if(r.classId)return all.find(x=>x.id===r.classId)?.campusId||'__legacy__';const related=r.studentId||r.personId||r.leadId;if(related){const p=all.find(x=>x.id===related);if(p&&p.id!==r.id)return p.campusId||(p.classId?all.find(x=>x.id===p.classId)?.campusId:undefined)||'__legacy__';}return '__legacy__';}
export function campusAllowed(role:string,allowed:string[],r:R,all:R[]){if(['Owner','Regional admin'].includes(role))return true;if(['templates','courses','lessons','quizzes'].includes(r.kind)&&!r.campusId)return true;if(r.kind==='staff')return (r.campusIds||[]).some((c:string)=>allowed.includes(c));return allowed.includes(campusOf(r,all));}
export function graduationReadiness(s:R,records:R[]=[]){
 const gaps:string[]=[],p=classAPolicy(s,records),tx=p?.state==='TX'||(!p&&Number(s.targetProgramHours)===180),nc=p?.state==='NC';
 const effective=nc?{...s,targetTheory:50}:tx?{...s,targetTheory:54}:s;
 if(!theoryState(effective).signed)gaps.push('Theory final and completion review');
 const d=drivingTimeSummary(s);
 if(nc){
  if(instructionHours(s,'Classroom')<50)gaps.push('NC minimum: 50 classroom hours');
  if(instructionHours(s,'Yard')<50)gaps.push('NC minimum: 50 field instruction hours');
  if(d.studentDrivingHours<20)gaps.push('NC minimum: 20 actual highway driving hours');
  if(d.observationHours<40)gaps.push('NC minimum: 40 highway observation hours');
  if(d.nightDrivingHours<3)gaps.push('NC minimum: 3 dusk-to-dawn highway driving hours');
  if(d.unclassifiedRoadHours>0)gaps.push('NC minimum: classify recorded road sessions');
 }else if(tx){
  const other=programContactTotals(s,records);
  if(instructionHours(s,'Classroom')<54)gaps.push('Texas program: 54 classroom hours');
  if(recordedTrainingHours(s,'Yard')<61)gaps.push('Texas program: 61 field contact hours');
  if(recordedTrainingHours(s,'Road')<58)gaps.push('Texas program: 58 road and track contact hours');
  if(other.testing<3)gaps.push('Texas program: 3 testing / retesting contact hours');
  if(other.placement<4)gaps.push('Texas program: 4 job placement contact hours');
  if(d.unclassifiedRoadHours>0)gaps.push('Texas program: classify road evidence as driving or observation');
 }else{
  if(instructionHours(s,'Yard')<Number(s.targetYard||0))gaps.push('Yard planned hours');
  const categories=['targetRoadDriving','targetRoadObservation'].some(k=>s[k]!==undefined&&s[k]!==null&&s[k]!=='');
  if(categories){
   if(s.targetRoadDriving!==undefined&&s.targetRoadDriving!==null&&s.targetRoadDriving!==''&&d.studentDrivingHours<Number(s.targetRoadDriving))gaps.push('Actual student-operated road driving hours');
   if(s.targetRoadObservation!==undefined&&s.targetRoadObservation!==null&&s.targetRoadObservation!==''&&d.observationHours<Number(s.targetRoadObservation))gaps.push('Separate road observation hours');
   if(d.unclassifiedRoadHours>0)gaps.push('Road instruction hours awaiting student-driving versus observation classification');
  }else if(instructionHours(s,'Road')<Number(s.targetRoad||0))gaps.push('Road planned instruction hours (observation excluded)');
  if(s.targetNightDriving!==undefined&&s.targetNightDriving!==null&&s.targetNightDriving!==''&&d.nightDrivingHours<Number(s.targetNightDriving))gaps.push('Instructor-attested night driving hours');
 }
 for(const phase of ['Yard','Road'] as const)for(const skill of skills[phase])if(latestSkill(s,skill)?.level!=='Proficient')gaps.push(skill+' proficiency');
 if(s.testResult!=='Passed')gaps.push('Documented skills test pass');
 gaps.push(...schoolLessonGraduationGaps(s,records));return {gaps,ready:gaps.length===0};
}
export function validateEnterprise(r:R,records:R[]=[],old?:R){
 const validDate=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
 if(r.kind==='tasks'&&r.operationsCase){
  if(!['Open','In progress','Complete'].includes(r.status)||!['Training support','Attendance support','Enrollment review','Funding follow-up','Vehicle service','Career support','General follow-up'].includes(r.category))return 'Choose a valid support category and status.';
  if(typeof r.owner!=='string'||!r.owner.trim()||r.owner.length>200||!validDate(r.due)||typeof r.plan!=='string'||!r.plan.trim()||r.plan.length>4000)return 'Support cases need an owner, valid due date and specific plan (up to 4,000 characters).';
  if(r.nextReview&&!validDate(r.nextReview))return 'Choose a valid next-review date.';
  if(r.outcome!=null&&(typeof r.outcome!=='string'||r.outcome.length>4000))return 'Outcome must be text up to 4,000 characters.';
  if(r.status==='Complete'&&!r.outcome?.trim())return 'Record the outcome before closing a support case.';
 }
 if(r.kind==='students'&&r.career){
  const c=r.career;if(typeof c!=='object'||Array.isArray(c)||!['Not started','Career coaching','Applications submitted','Interview scheduled','Offer received','Placed','Seeking another role'].includes(c.stage))return 'Choose a valid career stage.';
  for(const field of ['interviewDate','offerDate','startDate','followUp'])if(c[field]&&!validDate(c[field]))return 'Choose valid career dates.';
  for(const field of ['employer','jobTitle','owner'])if(c[field]!=null&&(typeof c[field]!=='string'||c[field].length>200))return 'Career text fields must be at most 200 characters.';
  for(const field of ['retention30','retention90'])if(c[field]&&!['Not checked','Still employed','No longer employed','Unable to contact'].includes(c[field]))return 'Choose a valid retention response.';
  if(typeof c.notes!=='string'||!c.notes.trim()||c.notes.length>4000)return 'Record a source or verification note for the career update.';
  if(c.stage==='Placed'&&(!c.employer?.trim()||!c.startDate))return 'Placement needs an employer and a job start date.';
 }
if(r.kind==='students'){if(r.ssn&&String(r.ssn).length>4)return 'Store only SSN last four digits in profile fields; use restricted encrypted evidence for the full document.';if(r.ssnLast4&&!/^\d{4}$/.test(r.ssnLast4))return 'SSN last four must be four digits.';if(r.status==='Graduated'&&!preservedGraduate(r,old)&&(!r.graduationReview?.instructor||!r.graduationReview?.date||graduationReadiness(r,records).gaps.some(x=>!x.startsWith('School lesson checkoff:')&&!x.startsWith('NC minimum:')&&!x.startsWith('Texas program:'))))return 'Complete the graduation evidence review before marking the student graduated.';}if(r.kind==='contracts'&&r.status==='Completed'&&!r.completedFile?.key)return 'Attach the completed signed contract before recording completion.';if(r.kind==='tpr'&&r.status==='Confirmed'&&!r.confirmationReference)return 'Record the FMCSA confirmation reference.';return null;}
export function renderTemplate(text:string,s:R,c?:R){const vars:any={student_name:s.name,first_name:s.name.split(' ')[0],class_name:c?.name||s.cohort||'',start_date:c?.startDate||s.startDate||'',campus_name:s.campusName||'',school_name:'Lone Star Truck Driving Academy'};return text.replace(/\{\{(\w+)\}\}/g,(all,k)=>vars[k]??all);}
