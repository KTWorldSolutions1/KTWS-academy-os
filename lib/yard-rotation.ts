import {returningStudent} from './returning-training.ts';
import {transferHold} from './school-transfers.ts';
import {campusOf} from './enterprise.ts';
import {activeSessions,instructionHours,today,type RecordData as R} from './training.ts';
import {instructorCredentialWarnings} from './staff-credentials.ts';
import {unresolvedVehicleDefects} from './training-dispatch.ts';
import {trainingManeuvers,reportFriday} from './campus-workflows.ts';
import {crewKind,crewChange,supplementalFieldWindows} from './field-crew.ts';
import {fieldInterval,fieldZone,yardIntervalConflict,roadEvidenceConflictsWithYard} from './field-time.ts';

export const yardActivities=['Pre-trip inspection',...trainingManeuvers,'Shifting'];
export const yardKinds=['yard-turns','yard-handoffs',crewKind];
export const yardInstructor=(r:R,c:string)=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(c)&&['Instructor','Campus manager'].includes(r.accessRole);
const blocking=(message:string,status=400)=>({error:message,status});
export function supplementalYard(all:R[],studentId:string,campusId:string,date:string){
 return all.filter(x=>x.kind==='training-assignments'&&x.phase==='Yard'&&x.supplemental===true&&
  x.status==='Confirmed'&&x.studentId===studentId&&x.campusId===campusId&&x.date===date);
}
export const yardTimeEditors=['Owner','Regional admin','Campus manager'];
function correctYardTime(r:R,old:R|undefined,all:R[],role:string,email:string,now:string){
 if(!yardTimeEditors.includes(role))return blocking('Only campus management can correct completed turn times.',403);
 if(!old||old.kind!=='yard-turns'||old.status!=='Completed'||r.status!=='Completed'||r.campusId!==old.campusId||r.revision!==old.revision)return blocking('Reload the completed turn before correcting it.',409);
 if(['employeeId','date','studentId','unitId','activity','mode','startedAt','endedAt','minutes'].some(k=>r[k]!==old[k]))return blocking('Correct times through the correction form; other turn details cannot change.');
 const input=r.timeCorrection;
 const reason=typeof input?.reason==='string'?input.reason.trim():'';
 if(!reason||reason.length>1000)return blocking('Document the actual time and a correction reason (up to 1,000 characters).');
 const interval=fieldInterval(old.date,input.start,input.end,fieldZone(all,old.campusId),now);
 if(!interval)return blocking('Use actual start and end times on this training date, not future time, with at most 12 hours.');
 if(yardIntervalConflict(all,old,interval.startedAt,interval.endedAt,now)||roadEvidenceConflictsWithYard(all,old,interval.startedAt,interval.endedAt,now))return blocking('Corrected time overlaps another yard turn or road session for the student, truck or instructor.',409);
 const before={startedAt:old.startedAt,endedAt:old.endedAt,minutes:old.minutes};
 const correction={before,after:interval,reason,at:now,by:email};
 // Canonical record is rebuilt from the saved revision; callers cannot rewrite any unrelated evidence or correction history.
 for(const key of Object.keys(r))delete r[key];
 Object.assign(r,old,interval,{timeCorrections:[...(old.timeCorrections||[]),correction]});
 return null;
}
export function yardChange(r:R,old:R|undefined,all:R[],role:string,email:string,now:string){
 if(r.kind===crewKind)return crewChange(r,old,all,role,email,now);
 if(r.timeCorrection!==undefined)return correctYardTime(r,old,all,role,email,now);
 if(JSON.stringify(r.timeCorrections||[])!==JSON.stringify(old?.timeCorrections||[]))return blocking('Time correction history is managed by the server.',403);
 const staff=all.find(x=>x.id===r.employeeId&&yardInstructor(x,r.campusId));
 if(!staff)return blocking('Choose an active instructor at this campus.');
 if(role==='Instructor'&&String(staff.email||'').toLowerCase()!==email.toLowerCase())return blocking('Instructors can record only their own rotations and updates.',403);
 if(!r.date||!reportFriday(r.date)||r.date>today())return blocking('Choose today or a past training date.');
 if(old&&['employeeId','date','studentId','unitId','activity','mode','startedAt'].some(k=>old[k]!==r[k]))return blocking('Saved turn details are fixed. Cancel the entry and add a new turn.');
 if(r.kind==='yard-handoffs'){
  if(r.status!=='Submitted'||r.id!==['yard-update',r.employeeId,r.campusId,r.date].join(':')||typeof r.notes!=='string'||!r.notes.trim()||r.notes.length>2000)return blocking('Enter an instructor update of up to 2,000 characters.');
  Object.assign(r,{submittedBy:email,submittedAt:now});return null;
 }
 // A quick start requires a matching active truck. It uses the same server timer and safeguards as a queued turn.
 const direct=!old&&r.status==='In progress';
 if(direct&&(!all.some(x=>x.kind===crewKind&&x.campusId===r.campusId&&x.date===r.date&&x.status==='Active'&&x.phase==='Yard'&&x.unitId===r.unitId&&x.employeeId===r.employeeId&&x.studentIds?.includes(r.studentId))||all.some(x=>x.kind==='yard-turns'&&x.id!==r.id&&x.campusId===r.campusId&&x.studentId===r.studentId&&['Queued','In progress'].includes(x.status))))return blocking('Start a matching truck assignment and finish or use any existing queued turn first.',409);
 if(old?.status==='In progress'&&r.status==='In progress'){
  if(typeof r.notes!=='string'||r.notes.length>2000)return blocking('Enter coaching notes of up to 2,000 characters.');
  const notes=r.notes;
  for(const key of Object.keys(r))delete r[key];
  Object.assign(r,old,{notes,notesUpdatedAt:now,notesUpdatedBy:email});
  return null;
 }
 const allowed=!old?['Queued','In progress']:old.status==='Queued'?['In progress','Cancelled']:old.status==='In progress'?['Completed','Cancelled']:[];
 if(!allowed.includes(r.status))return blocking('Reload the rotation before changing this turn.',409);
 if(!yardActivities.includes(r.activity)||!['Driving','Observing','Pre-trip'].includes(r.mode)||(r.activity==='Pre-trip inspection')!==(r.mode==='Pre-trip'))return blocking('Choose a valid activity and participation type.');
 if(r.endedAt!=null||r.minutes!=null||(!old&&r.startedAt!=null))return blocking('Turn timestamps and minutes are recorded by the server.');
 if(r.status==='Cancelled')return null;
 if(r.notes!==undefined&&(typeof r.notes!=='string'||r.notes.length>2000))return blocking('Enter coaching notes of up to 2,000 characters.');
 if(r.status!=='Completed'){const hold=transferHold(all,r.studentId,'Yard',r.date);if(hold)return blocking(hold,409);}
 if(r.date!==today()&&r.status!=='Completed')return blocking('New turns and starts must be recorded on the current training day.');
 const student=all.find(x=>x.kind==='students'&&x.id===r.studentId&&campusOf(x,all)===r.campusId);
 if(student&&returningStudent(student,all,r.date)){
  const local=new Date(now).toLocaleTimeString('en-GB',{timeZone:fieldZone(all,r.campusId),hour:'2-digit',minute:'2-digit'});
  const assigned=supplementalFieldWindows(student,all,r.campusId,r.date,'Yard',r.employeeId,r.unitId).some(x=>
    local<x.end&&(r.status==='Queued'||x.start<=local));
  if(r.status!=='Completed'&&!assigned)return blocking('Check the confirmed supplemental block, instructor and truck before starting.',409);
 }else if(student&&!['Yard','Road'].includes(student.status))return blocking('Choose a Yard or Road student.');
 r.queuedAt=old?old.queuedAt:now;
 if(!student)return blocking('Choose a student currently assigned to Yard or Road.');
 if(r.status==='Completed'){
  const start=Date.parse(old!.startedAt),end=Date.parse(now);
  if(!Number.isFinite(start)||end<=start)return blocking('The turn has no valid start time.');
  if(typeof r.notes!=='string'||r.notes.length>2000)return blocking('Enter notes of up to 2,000 characters.');
  Object.assign(r,{endedAt:now,minutes:Math.round((end-start)/600)/100});return null;
 }
 const vehicle=all.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===r.campusId&&x.status==='Ready');
 if(!vehicle||unresolvedVehicleDefects(all,r.unitId).length)return blocking('Choose a ready campus truck with no unresolved defects.',409);
 if(r.status==='Queued'&&all.some(x=>x.kind==='yard-turns'&&x.id!==r.id&&x.date===r.date&&x.studentId===r.studentId&&x.activity===r.activity&&x.mode===r.mode&&['Queued','In progress'].includes(x.status)))return blocking('This student already has this turn queued or in progress. Refresh the board.',409);
 if(r.status==='In progress'){
  if(all.some(x=>x.kind===crewKind&&x.campusId===r.campusId&&x.status==='Active'&&((x.unitId===r.unitId&&(x.phase!=='Yard'||x.employeeId!==r.employeeId||!x.studentIds?.includes(r.studentId)))||(x.unitId!==r.unitId&&(x.employeeId===r.employeeId||x.studentIds?.includes(r.studentId))))))return blocking('This student, instructor or truck has a different active truck assignment. Update the truck roster first.',409);
  if((staff.expiry&&staff.expiry<r.date)||instructorCredentialWarnings(all,staff.id,r.campusId,r.date).length)return blocking('An instructor credential requires review before starting.',409);
  if(all.some(x=>x.kind==='yard-turns'&&x.id!==r.id&&x.status==='In progress'&&(x.studentId===r.studentId||((r.mode==='Driving'&&x.mode!=='Observing'||x.mode==='Driving'&&r.mode!=='Observing')&&(x.unitId===r.unitId||x.employeeId===r.employeeId)))))return blocking('The student, truck, or instructor already has an active turn.',409);
  Object.assign(r,{startedAt:now});
 }
 return null;
}
export function yardWeek(records:R[],campusId:string,friday:string){
 const inWeek=records.filter(r=>yardKinds.includes(r.kind)&&r.campusId===campusId&&reportFriday(r.date)===friday);
 const turns=inWeek.filter(r=>r.kind==='yard-turns'&&r.status==='Completed');
 const minutes=(mode:string)=>Math.round(turns.filter(r=>r.mode===mode).reduce((n,r)=>n+Number(r.minutes||0),0));
 const updates=inWeek.filter(r=>r.kind==='yard-handoffs'&&r.status==='Submitted').sort((a,b)=>a.date.localeCompare(b.date));
 const coaching=records.filter(r=>r.kind==='students'&&campusOf(r,records)===campusId)
  .flatMap(r=>trainingManeuvers.flatMap(skill=>{
   const grade=(r.evaluations||[]).filter((e:any)=>e.skill===skill&&e.date&&reportFriday(e.date)===friday).at(-1);
   return grade&&grade.level!=='Proficient'?[r.name+' · '+skill+' ('+grade.level+')']:[];
  }));
 return {turns:turns.length,driving:minutes('Driving'),observing:minutes('Observing'),updates,coaching};
}
export function studentTestingChecks(student:R){
 const checks:string[]=[];
 if(['Classroom','Enrolled','Enrollment pending','Waiting for permit'].includes(student.status))checks.push('Office: verify permit and training stage.');
 const goal=Number(student.targetTheory||0);
 if(goal>0&&instructionHours(student,'Classroom')<goal)checks.push('Classroom instructor: review verified theory hours.');
 const evaluated=trainingManeuvers.map(skill=>({skill,grade:(student.evaluations||[]).filter((e:any)=>e.skill===skill).at(-1)}));
 const coaching=evaluated.filter(x=>x.grade&&x.grade.level!=='Proficient').map(x=>x.skill);
 if(coaching.length)checks.push('Yard instructor: review coaching and recheck '+coaching.join(', ')+'.');
 if(evaluated.some(x=>!x.grade))checks.push('Yard instructor: review missing maneuver evaluations.');
 if(!activeSessions(student).some((s:any)=>s.phase==='Road'&&s.studentOperatedVehicle&&s.hours>0))checks.push('Road instructor: review student driving evidence.');
 return checks;
}
