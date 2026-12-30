import {classAPolicy,programContactTotals} from './campus-training-policy.ts';
export type RecordData={id:string;kind:string;name:string;status:string;revision?:number;[key:string]:any};
export const phases=['Classroom','Yard','Road'] as const;
export const moods={green:{face:'☺',label:'On track'},yellow:{face:'😐',label:'Needs coaching'},red:{face:'☹',label:'Needs intervention'}};
export const skills={Classroom:['Vehicle systems','Safe operating procedures','Hours of service','Trip planning','Hazard awareness'],Yard:['Pre-trip inspection','Coupling / uncoupling','Straight-line backing','Offset backing — left','Offset backing — right','90° alley dock'],Road:['Vehicle control','Shifting / speed management','Lane positioning','Turns / intersections','Space management','Hazard response','Railroad crossings']};
export const criteria={Classroom:['Explains concept correctly','Applies concept to a scenario','Demonstrates understanding independently'],Yard:['Setup and positioning','Observation and safety checks','Vehicle control','Accuracy and completion'],Road:['Observation and judgment','Vehicle control','Traffic / speed compliance','Safe space management']};
export const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
export function activeSessions(s:RecordData){const all=s.sessions||[];const replaced=new Set(all.map((x:any)=>x.correctionOf).filter(Boolean));return all.filter((x:any)=>!replaced.has(x.id)&&x.attendance!=='Voided');}
export function instructionHours(s:RecordData,phase?:string){return activeSessions(s).filter((x:any)=>['Present','Late','Left early'].includes(x.attendance)&&x.mode!=='Observation'&&(!phase||x.phase===phase)).reduce((n:number,x:any)=>n+Number(x.hours||0),0);}
/** Recorded attendance includes observation; theory credit remains instruction only. */
export function recordedTrainingHours(s:RecordData,phase?:string){return activeSessions(s).filter((x:any)=>['Present','Late','Left early'].includes(x.attendance)&&(!phase||x.phase===phase)).reduce((n:number,x:any)=>n+Number(x.hours||0),0);}
/** Planning progress caps each category: excess yard time cannot replace road time. */
export function categoryHourProgress(s:RecordData,records:RecordData[]=[]){
 return computePlan(s,records).summary;
}
export function categoryPlan(s:RecordData,records:RecordData[],campus:string){
 if(!campus||s.kind!=='students'||s.campusId!==campus||!classAPolicy(s,records))return null;
 const plan=computePlan(s,records);
 if(plan.categories.some(r=>!Number.isFinite(r.logged)||r.logged<0))return null;
 return plan;
}
function computePlan(s:RecordData,records:RecordData[]){
 const sessions=activeSessions(s).filter((x:any)=>['Present','Late','Left early'].includes(x.attendance));
 const sum=(test:(x:any)=>boolean)=>sessions.filter(test).reduce((n:number,x:any)=>n+Number(x.hours||0),0);
 const policy=classAPolicy(s,records),tx=policy?.state==='TX'||Number(s.targetProgramHours)===180,nc=policy?.state==='NC';
 const theory=nc?50:tx?54:Number(s.targetTheory||50),yard=nc?50:tx?61:Number(s.targetYard||50),road=nc?60:tx?58:Number(s.targetRoad||60);
 const drive=nc?20:tx?0:Number(s.targetRoadDriving||0),observe=nc?40:tx?0:Number(s.targetRoadObservation||0);
 const roadRows:[string,number,number][]=drive+observe>0?[
  ['Road driving',drive,sum(x=>x.phase==='Road'&&x.mode==='Student driving'&&x.studentOperatedVehicle===true)],
  ['Road observation',observe,sum(x=>x.phase==='Road'&&x.mode==='Observation')]
 ]:[['Road and track',road,recordedTrainingHours(s,'Road')]];
 const extra=tx?programContactTotals(s,records):{testing:0,placement:0};
 const target=nc?160:tx?180:Math.max(Number(s.targetProgramHours||0),theory+yard+(drive+observe>0?drive+observe:road));
 const parts:[string,number,number][]=[
  ['Classroom',theory,instructionHours(s,'Classroom')],
  ['Yard',yard,nc?instructionHours(s,'Yard'):recordedTrainingHours(s,'Yard')],...roadRows];
 if(tx)parts.push(['Testing',3,extra.testing],['Placement',4,extra.placement]);
 const categories=parts.map(([label,required,logged])=>({label,required,logged,remaining:Math.max(0,required-logged)}));
 const credited=categories.reduce((n,r)=>n+Math.min(r.required,r.logged),0);
 return {categories,summary:{target,credited,remaining:Math.max(0,target-credited),percent:target>0?Math.min(100,Math.round(credited/target*10000)/100):0}};
}
export function latestDaily(s:RecordData,phase:string,day?:string){return activeSessions(s).filter((x:any)=>x.phase===phase&&(!day||x.date===day)).sort((a:any,b:any)=>(a.date+(a.createdAt||'')).localeCompare(b.date+(b.createdAt||''))).at(-1);}
export function latestSkill(s:RecordData,skill:string){return (s.evaluations||[]).filter((x:any)=>x.skill===skill).at(-1);}
export function latestFinal(s:RecordData){return (s.assessments||[]).filter((a:any)=>a.type==='Theory final').at(-1);}
// A missing hours target is not evidence of a zero-hour plan.
// Preserve existing signed records for historical review.
export function needsTheoryTarget(s:RecordData){
 return !String(s.targetTheory??'').trim()||!Number.isFinite(Number(s.targetTheory))||Number(s.targetTheory)<0;
}
export function theoryState(s:RecordData){const final=latestFinal(s);const passed=!!final&&Number(final.score)>=80;const hoursMet=instructionHours(s,'Classroom')>=Number(s.targetTheory||0);const signed=!!s.theorySignoff&&s.theorySignoff.assessmentId===final?.id&&passed&&hoursMet;return {final,passed,hoursMet,signed,label:signed?'Theory complete':passed&&!hoursMet?'Final passed • planned hours incomplete':passed?'Final passed • review pending':final?'Retake / remediation required':'Final assessment pending'};}
export function gradeSummary(s:RecordData){const a=s.assessments||[];return {attempts:a.length,average:a.length?Math.round(a.reduce((n:number,x:any)=>n+Number(x.score),0)/a.length):null,below:a.filter((x:any)=>Number(x.score)<80).length};}
export function duration(start:string,end:string,breakMinutes:number){const a=start.split(':').map(Number),b=end.split(':').map(Number);return Math.max(0,Math.round(((b[0]*60+b[1]-a[0]*60-a[1]-breakMinutes)/60)*100)/100);}
/** Audit-aware interval check: corrected entries supersede originals. */
export function overlappingTrainingSession(student:RecordData){
 const active=activeSessions(student).filter((x:any)=>['Present','Late','Left early'].includes(x.attendance)&&x.start&&x.end&&x.date);
 const sorted=active.slice().sort((a:any,b:any)=>(a.date+' '+a.start).localeCompare(b.date+' '+b.start));
 for(let i=1;i<sorted.length;i++){
  const prior=sorted[i-1],next=sorted[i];
  if(prior.date===next.date&&prior.end>next.start)return {first:prior.id||'',second:next.id||'',date:next.date};
 }
 return null;
}
export function preservedGraduate(r:RecordData,old?:RecordData){
 if(!old||old.kind!=='students'||r.kind!=='students'||old.status!=='Graduated'||r.status!=='Graduated'||r.id!==old.id)return false;
 if(!['campusId','classId','program','startDate','finishDate','targetTheory','evaluations','assessments','theorySignoff','graduationReview','testDate','testResult','examiner'].every(k=>JSON.stringify(old[k])===JSON.stringify(r[k])))return false;
 if(JSON.stringify(old.sessions)===JSON.stringify(r.sessions))return true;
 // Already-graduated students may append one actual supplemental road interval.
 // The records endpoint independently validates approved block, actual driver,
 // instructor, campus, conflicts, authorization and immutable prior history.
 // This does not approve graduation, theory, TPR or a new graduation transition.
 const previous=old.sessions||[],next=r.sessions||[];
 if(!Array.isArray(next)||next.length!==previous.length+1||previous.some((x:any,i:number)=>JSON.stringify(x)!==JSON.stringify(next[i])))return false;
 const row=next.at(-1);
 return row?.source==='Yard road group'&&typeof row.roadGroupId==='string'&&!!row.roadGroupId&&row.phase==='Road'&&row.attendance==='Present'&&!row.correctionOf&&!row.historicalAllocation&&
  ['Student driving','Observation'].includes(row.mode)&&row.studentOperatedVehicle===(row.mode==='Student driving')&&!!row.start&&!!row.end&&Number(row.hours)>0;
}
export function validateRecord(r:RecordData,old?:RecordData){
 if(typeof r.id!=='string'||r.id.length>100||typeof r.name!=='string'||!r.name.trim()||r.name.length>200)return 'A valid name and record ID are required.';
 if(r.kind==='students'&&r.reportedClassroomHours!==old?.reportedClassroomHours&&r.reportedClassroomHours!=null&&r.reportedClassroomHours!==''&&
  (!['number','string'].includes(typeof r.reportedClassroomHours)||!String(r.reportedClassroomHours).trim()||!Number.isFinite(Number(r.reportedClassroomHours))||Number(r.reportedClassroomHours)<0))return 'Reported classroom hours must be a nonnegative number.';
 if(r.kind==='students')for(const field of ['targetRoadDriving','targetRoadObservation','targetNightDriving'])if(r[field]!==undefined&&r[field]!==null&&r[field]!==''&&(!Number.isFinite(Number(r[field]))||Number(r[field])<0||Number(r[field])>200))return 'Road driving and observation targets must be valid, nonnegative school-approved planning hours.';
 for(const key of ['sessions','evaluations','assessments','documents'])if(r[key]!=null&&!Array.isArray(r[key]))return 'Invalid '+key;
 const seenSessions=new Map<string,any>(), correctedSessions=new Set<string>();
 for(const s of r.sessions||[]){
  if(s.attendance==='Voided'){
   const original=seenSessions.get(s.correctionOf);
   if(!s.id||seenSessions.has(s.id)||!original||correctedSessions.has(s.correctionOf)||
    original.attendance==='Voided'||original.date!==s.date||original.phase!==s.phase||
    Number(s.hours)!==0||s.mood||s.studentOperatedVehicle||Number(s.nightDrivingHours||0)!==0||
    !s.instructor?.trim()||!s.correctionReason?.trim())return 'A void requires an active entry on the same date and phase, a reason, and zero hours.';
  }
  if(s.id)seenSessions.set(s.id,s);
  if(s.correctionOf)correctedSessions.add(s.correctionOf);
  if(!phases.includes(s.phase)||!['Present','Absent','Excused','Late','Left early','Voided'].includes(s.attendance)||!Number.isFinite(Number(s.hours))||Number(s.hours)<0||Number(s.hours)>1000)return 'Invalid attendance or instruction hours.';if(s.mood&&!Object.keys(moods).includes(s.mood))return 'Invalid progress rating.';if(s.mood==='red'&&!s.notes?.trim())return 'Red ratings require an intervention note.';if(s.id&&(!s.instructor?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||Number(s.hours)>12))return 'Daily entries require a date, instructor and at most 12 hours.';if(s.id&&!['Absent','Excused','Voided'].includes(s.attendance)&&s.start&&s.end&&(s.end<=s.start||Math.abs(duration(s.start,s.end,Number(s.breakMinutes||0))-Number(s.hours))>.02))return 'Instruction hours must match the recorded time and breaks.';if(['Absent','Excused'].includes(s.attendance)&&Number(s.hours)!==0)return 'Absent and excused entries must have zero hours.';if(s.nightDrivingHours!==undefined&&s.nightDrivingHours!==null&&s.nightDrivingHours!==''){const night=Number(s.nightDrivingHours);if(!Number.isFinite(night)||night<0||night>Number(s.hours)||night>12)return 'Night driving evidence cannot exceed actual recorded session hours.';if(night>0&&(s.phase!=='Road'||s.mode!=='Student driving'||s.studentOperatedVehicle!==true||!['Present','Late','Left early'].includes(s.attendance)||typeof s.nightDrivingEvidence!=='string'||s.nightDrivingEvidence.trim().length<10))return 'Night driving hours require actual student-operated road driving and instructor evidence of the time, route and dusk-to-dawn conditions.';}}
 const overlap=overlappingTrainingSession(r);if(overlap)return 'Overlapping training sessions on '+overlap.date+' would double-count student hours. Correct one entry with an auditable new log.';
 for(const a of r.assessments||[]){if(!a.id||!a.instructor?.trim()||!Number.isFinite(Number(a.score))||Number(a.score)<0||Number(a.score)>100||!['Quiz','Theory final','Practical assessment'].includes(a.type))return 'Invalid assessment.';if(a.total!=null&&(!Number.isInteger(Number(a.total))||Number(a.total)<1||!Number.isInteger(Number(a.correct))||Number(a.correct)<0||Number(a.correct)>Number(a.total)||Math.abs(Number(a.score)-Math.round(Number(a.correct)/Number(a.total)*10000)/100)>.01))return 'Grade must match the number of correct answers.';if(Number(a.score)<80&&!a.remediation?.trim())return 'Scores below 80% require a remediation plan.';}
 for(const e of r.evaluations||[]){if(!e.id||!e.instructor?.trim()||!phases.includes(e.phase)||!skills[e.phase as keyof typeof skills].includes(e.skill))return 'Invalid skill evaluation.';if(e.level==='Proficient'&&(!e.signed||e.criticalError||criteria[e.phase as keyof typeof criteria].some(c=>e.rubric?.[c]!=='Independent')))return 'Proficiency requires independent performance in each criterion, no critical errors and instructor sign-off.';if(e.criticalError&&!e.notes?.trim())return 'Critical errors require a note.';}
 if(preservedGraduate(r,old))return null;
 if(r.theorySignoff&&!theoryState(r).signed)return 'Theory sign-off requires the latest theory final score to be at least 80% and the school’s planned classroom hours to be recorded.';
 if(['Test preparation','Graduated'].includes(r.status)&&r.kind==='students'&&!theoryState(r).signed)return 'Complete the theory review and 80% final requirement before marking test preparation or graduation.';
 return null;
}
export function preserveHistory(old:RecordData,next:RecordData){for(const key of ['sessions','evaluations','assessments']){const prev=old[key]||[],arr=next[key]||[];if(arr.length<prev.length)return 'Training history cannot be deleted.';for(let i=0;i<prev.length;i++)if(JSON.stringify(prev[i])!==JSON.stringify(arr[i]))return 'Saved training history cannot be overwritten. Add a correction or a new evaluation.';}return null;}
