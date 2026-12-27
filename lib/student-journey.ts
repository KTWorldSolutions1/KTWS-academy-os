import {historicalFacts} from './historical-theory.ts';
import type {RecordData as R} from './training.ts';
import {activeSessions,instructionHours,recordedTrainingHours,latestFinal,skills,latestSkill} from './training.ts';
import {classAPolicy} from './campus-training-policy.ts';
import {drivingTimeSummary} from './attendance.ts';
import {latestEvidence} from './student-documents.ts';
import {graduationReadiness} from './enterprise.ts';
export const STUDENT_JOURNEY_STAGES=[
 {id:'Enrolling',title:'Joining Lone Star',short:'Enrollment',emoji:'🪪',description:'Campus admissions confirms your class, funding and the enrollment packet.'},
 {id:'Classroom',title:'Professional driver classroom',short:'Theory',emoji:'🎓',description:'FMCSA theory, driver logging, hours of service, map reading and legal trip planning.'},
 {id:'Permit',title:'Commercial learner permit preparation',short:'Permit',emoji:'📖',description:'Prepare for General Knowledge, Air Brakes and Combination Vehicles and complete your CDL permit requirements.'},
 {id:'Yard',title:'Range & pre-trip training',short:'Yard',emoji:'🚚',description:'Practice vehicle inspections, backing and range maneuvers with instructor coaching.'},
 {id:'Road',title:'Behind-the-wheel road training',short:'Road',emoji:'🛣️',description:'Build road-driving skill in actual supervised operation with auditable driving hours.'},
 {id:'Testing',title:'Final preparation & CDL testing',short:'Testing',emoji:'📝',description:'Check testing readiness and outstanding school requirements before graduation.'},
 {id:'Graduated',title:'Lone Star graduate',short:'Graduate',emoji:'🏅',description:'Your school has recorded graduation; licensing and employer eligibility are separately verified.'},
] as const;
export type JourneyStage=typeof STUDENT_JOURNEY_STAGES[number];
export function currentJourneyStage(s:R){
 if(s.status==='Graduated')return 6;
 if(s.status==='Test preparation'||s.status==='Testing')return 5;
 if(s.status==='Road')return 4;
 if(s.status==='Yard')return 3;
 if(s.status==='Waiting for permit'||s.status==='Permit pending'||s.permitStatus==='Waiting for permit')return 2;
 if(['Classroom','Theory'].includes(s.status))return 1;
 return 0;
}
export function studentJourney(s:R,records:R[]){
 const certificate=historicalFacts(s,records).some(x=>x.category==='School graduation certificate');
 const now=certificate?6:currentJourneyStage(s),klass=records.find(r=>r.kind==='classes'&&r.id===s.classId),theoryFinal=latestFinal(s),drive=drivingTimeSummary(s);
 const docFlags=['Enrollment agreement','Driver license','Commercial learner permit'].filter(x=>!latestEvidence(s,x)?.verified);
 const policy=classAPolicy(s,records),theoryTarget=policy?.theory??Number(s.targetTheory||50),rangeTarget=policy?.field??Number(s.targetYard||50);
 const theoryHours=instructionHours(s,'Classroom'),rangeHours=policy?.state==='TX'?recordedTrainingHours(s,'Yard'):instructionHours(s,'Yard'),roadHours=drive.studentDrivingHours,roadRecorded=recordedTrainingHours(s,'Road');
 const rangeCount=skills.Yard.filter(x=>latestSkill(s,x)?.level==='Proficient').length,roadCount=skills.Road.filter(x=>latestSkill(s,x)?.level==='Proficient').length;
 const graduated=certificate||s.status==='Graduated',ready=graduationReadiness(s,records);
 const stages=STUDENT_JOURNEY_STAGES.map((p,i)=>{
  let verified=false,evidence='';
  if(i===0){verified=!!s.classId&&!!latestEvidence(s,'Enrollment agreement')?.verified;evidence=verified?'Class assignment and signed agreement reviewed':'Class assignment and verified agreement required';}
  if(i===1){verified=!!theoryFinal&&Number(theoryFinal.score)>=80&&theoryHours>=theoryTarget;evidence=theoryHours+'/'+theoryTarget+' classroom hours recorded'+(theoryFinal?' • Final score '+theoryFinal.score+'%':' • Theory final not recorded');}
  if(i===2){verified=!!latestEvidence(s,'Commercial learner permit')?.verified||s.permitStatus==='Verified';evidence=verified?'Permit evidence verified':'Commercial learner permit pending school review';}
  if(i===3){verified=rangeCount===skills.Yard.length&&rangeHours>=rangeTarget;evidence=rangeHours+'/'+rangeTarget+' range hours • '+rangeCount+'/'+skills.Yard.length+' skills rated proficient';}
  if(i===4){const hoursMet=policy?.state==='NC'?roadHours>=policy.highwayDriving&&drive.observationHours>=policy.highwayObservation&&drive.nightDrivingHours>=policy.nightDriving:policy?.state==='TX'?roadRecorded>=policy.roadAndTrack&&roadHours>0:roadHours>=Number(s.targetRoadDriving||20);verified=roadCount===skills.Road.length&&hoursMet;evidence=(policy?.state==='NC'?roadHours+'/20 actual driving · '+drive.observationHours+'/40 highway observation · '+drive.nightDrivingHours+'/3 dusk-to-dawn (within driving)':policy?.state==='TX'?roadRecorded+'/58 road and track · '+roadHours+' actual driving':roadHours+' student-driving hours')+' • '+roadCount+'/'+skills.Road.length+' road skills rated proficient';}
  if(i===5){verified=graduated&&ready.ready;evidence=ready.ready?'School readiness checklist shows no missing items':'Outstanding training checklist: '+ready.gaps.length+' item(s)';}
  if(i===6){verified=graduated;evidence=graduated?'Graduation status recorded by school':'Graduation not yet recorded';}
  return {...p,index:i,selected:i===now,completed:verified,evidence};
 });
 const pace=stages.filter(x=>x.completed).length;
 let callout='Your school has not assigned a class yet. Contact admissions about the next start date.';
 if(now===0)callout=docFlags.length?'Start with your enrollment checklist: '+docFlags.join(', '):'Ask admissions to confirm your class and funding authorization.';
 if(now===1)callout='Review your theory lessons, study workshops and instructor knowledge checks before Friday.';
 if(now===2)callout='Study General Knowledge, Air Brakes and Combination Vehicles, and arrange your commercial learner permit test.';
 if(now===3)callout='Check your next yard assignment and practice the range skills your instructor has flagged.';
 if(now===4)callout='Review your instructor notes, road lesson times and your hours toward completion.';
 if(now===5)callout='Review your school completion checklist, upcoming tests and any missing items before graduation.';
 if(now===6)callout='Congratulations on your graduation! Build your Driver Pulse profile and explore CDL employment opportunities.';
 return {stageIndex:now,stageName:stages[now].title,stageLabel:stages[now].short,stages,verifiedMilestones:pace,totalMilestones:stages.length,callout,
  className:klass?.name||s.cohort||null,classStart:klass?.startDate||s.startDate||null,classEnd:klass?.endDate||null,permitStatus:s.permitStatus||'Not verified',
  enrollmentGaps:docFlags,theoryHours,rangeHours,roadDrivingHours:roadHours,percent:Math.round((now/6)*100),
  note:'Stage placement comes from the campus record. A stage label does not prove hours, permit eligibility, instructor proficiency or FMCSA TPR certification.'};
}
