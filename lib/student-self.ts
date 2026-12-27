import {historicalTheoryFor,historicalFacts,practiceCount} from './historical-theory.ts';
import {studentDisplayStatus} from './ceremony-recognition.ts';
import {historicalLedger,sourceAttendanceSummary} from './polischool-audit.ts';
import {studentGroupWindows,publishedRotationDays} from './group-plan.ts';
import {studentJourney} from './student-journey.ts';
import {studentFacingNotices} from './school-calendar.ts';
import {safeStudentDocuments,profilePhotoKey} from './student-documents.ts';
import {activeSessions,instructionHours,recordedTrainingHours,categoryHourProgress,latestSkill,skills,theoryState,type RecordData as R} from './training.ts';
import {classAPolicy,programContactTotals} from './campus-training-policy.ts';
import {drivingTimeSummary} from './attendance.ts';
import {lessonProgress} from './lesson-checkoffs.ts';
import {studentStudyLibrary} from './student-study.ts';
import {reviewProgress} from './driver-training-plan.ts';
import {campusZone} from './academy-one.ts';

/** Privacy-minimized, student-owned training view. Never expose enrollment
 * identifiers, financial information, private staff notes, R2 metadata, raw
 * tests, agency releases, or other students' names. */
export function studentSelfView(s:R,records:R[]){
 const campus=records.find(x=>x.kind==='campuses'&&x.id===s.campusId);
 const klass=records.find(x=>x.kind==='classes'&&x.id===s.classId&&x.campusId===s.campusId);
 const latest=activeSessions(s).filter(x=>x.date&&['Classroom','Yard','Road'].includes(x.phase))
   .sort((a,b)=>(b.date+(b.createdAt||'')).localeCompare(a.date+(a.createdAt||''))).slice(0,40);
 const driving=drivingTimeSummary(s),policy=classAPolicy(s,records);
 const targets=policy?.state==='NC'?{classroom:50,yard:50,road:60}:policy?.state==='TX'?{classroom:54,yard:61,road:58}:{classroom:Number(s.targetTheory||0),yard:Number(s.targetYard||0),road:Number(s.targetRoad||0)};
 const theory=theoryState({...s,targetTheory:targets.classroom});
  const historical=historicalTheoryFor(s,records);
 const programProgress=policy?{state:policy.state,...categoryHourProgress(s,records),...(policy.state==='NC'?{actualDrivingTarget:policy.highwayDriving,observationTarget:policy.highwayObservation,nightTarget:policy.nightDriving,night:driving.nightDrivingHours}:{testingTarget:policy.testing,placementTarget:policy.placement,...programContactTotals(s,records)})}:null;
 return {
  id:s.id,name:s.name,program:s.program||null,status:studentDisplayStatus(s,records),campus:campus?.name||'Assigned campus',
  portalNotices:studentFacingNotices(records,s.campusId,new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})),
  trainingClass:klass?{name:klass.name,startDate:klass.startDate||null,endDate:klass.endDate||null}:null,
  hours:{classroom:instructionHours(s,'Classroom'),yard:policy?.state==='TX'?recordedTrainingHours(s,'Yard'):instructionHours(s,'Yard'),roadInstruction:instructionHours(s,'Road'),roadRecorded:recordedTrainingHours(s,'Road'),actualDriving:driving.studentDrivingHours,observation:driving.observationHours,unclassified:driving.unclassifiedRoadHours},
  targets,programProgress,attendanceCarry:historicalLedger(s,records)?.comparisonTotal,sourceAttendance:sourceAttendanceSummary(s,records),
  theory:{
    historicalAverage:historical?.averagePercent??null,
    historicalResult:historical?.result??null,
    historicalPracticeTests:practiceCount(historical),
    attested:theory.signed,assessmentPassed:theory.passed,instructionComplete:theory.hoursMet,
    reviewedRecords:historicalFacts(s,records).map(x=>({category:x.category,date:x.date})),
    label:historical&&!theory.signed?'Historical theory grade: '+historical.averagePercent+'% — '+historical.result+'; completion evidence review pending':s.theorySignoff&&!theory.hoursMet?'Earlier sign-off recorded · hours need campus review':theory.label,finalScore:theory.final?Number(theory.final.score):null},
  lessonProgress:lessonProgress(records,s).map(x=>({name:x.name,phase:x.phase,status:x.status,completedOn:x.completedOn})),
  studyLibrary:studentStudyLibrary(s,records),
  driverDevelopment:(()=>{const p=reviewProgress(records,s);return {daysReviewed:p.daysReviewed,topicsReviewed:49-p.federalTopicsNotYetReviewed.length,totalTopics:49,needsAttention:p.openGaps};})(),
  journey:studentJourney(s,records),
  enrollmentDocuments:safeStudentDocuments(s),
  profilePhotoKey:profilePhotoKey(s),
  documentNotices:(s.documentRequests||[]).filter((r:any)=>r.status==='Requested'&&!(s.documents||[]).some((d:any)=>d.category===r.category&&d.verified)).map((r:any)=>({category:r.category,requestedAt:r.requestedAt,message:r.message||'Please upload this missing document.'})),
   skillCounts:{yardProficient:skills.Yard.filter(name=>latestSkill(s,name)?.level==='Proficient').length,yardTotal:skills.Yard.length,roadProficient:skills.Road.filter(name=>latestSkill(s,name)?.level==='Proficient').length,roadTotal:skills.Road.length},
  attendance:latest.map(x=>({date:x.date,phase:x.phase,attendance:x.attendance,hours:Number(x.hours)||0,mode:x.mode||'Instruction'})),
  groupWindows:studentGroupWindows(s,records,new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})),
  rotationAcknowledgments:publishedRotationDays(records).filter(r=>r.campusId===s.campusId&&r.date>=new Date().toLocaleDateString('en-CA',{timeZone:campus?campusZone(campus):'America/New_York'})&&(r.fullDay?.includes(s.id)||r.blocks?.some((slot:any)=>slot.studentIds?.includes(s.id)))).map(r=>({id:r.id,date:r.date,revision:Number(r.revision||0)})),
  nextLessons:records.filter(x=>x.kind==='training-assignments'&&x.campusId===s.campusId&&x.studentId===s.id&&s.status!=='Withdrawn'&&x.status==='Confirmed'&&x.date>=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}))
    .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,8)
    .map(x=>({date:x.date,start:x.start,end:x.end,phase:x.phase,status:x.status,topic:x.lessonObjective||'Lesson planned'})),
  notice:'Student progress from saved school records. Recorded training hours are not FMCSA certification, and planned lessons are not attendance. Contact your campus to correct or discuss an entry.'
 };
}
export function allowedStudentAccount(student:R,link:{student:string;campus:string;active:number}){
 return !!student&&student.kind==='students'&&student.id===link.student&&student.campusId===link.campus&&link.active===1&&student.status!=='Withdrawn';
}

