import {campusOf} from './enterprise.ts';
import {fieldClock,fieldZone} from './field-time.ts';
import {returningStudent,regularFieldStudent} from './returning-training.ts';
import {transferHold} from './school-transfers.ts';
import {instructorCredentialWarnings} from './staff-credentials.ts';
import {unresolvedVehicleDefects} from './training-dispatch.ts';
import {studentGroupWindows} from './group-plan.ts';
import type {RecordData as R} from './training.ts';

export const crewKind='field-crews';
export const crewStaff=(r:R,c:string)=>r.kind==='staff'&&r.status==='Active'&&r.campusIds?.includes(c)&&['Instructor','Campus manager'].includes(r.accessRole);
export const crewId=(campus:string,truck:string,date:string)=>['field-crew',campus,truck,date].join(':');
// A published, confirmed supplemental GROUP authorizes the time window, not a particular truck.
export function supplementalFieldWindows(s:R,all:R[],campus:string,date:string,phase:string,employee?:string,unit?:string){
 if(s.campusId!==campus||!['Yard','Road'].includes(phase)||all.some(x=>x.kind==='closures'&&x.status==='Confirmed'&&x.campusId===campus&&x.startDate<=date&&date<=x.endDate))return [];
 const group=studentGroupWindows(s,all,date).filter(w=>w.date===date&&w.label==='Supplemental group');
 const individual=all.filter(x=>x.kind==='training-assignments'&&x.campusId===campus&&x.studentId===s.id&&x.date===date&&x.phase===phase&&x.status==='Confirmed'&&x.supplemental===true&&(!employee||x.employeeId===employee)&&(!unit||x.unitId===unit));
 return [...group,...individual].map(w=>({start:w.start,end:w.end}));
}
export function crewStudentIssue(s:R,all:R[],campus:string,date:string,phase:string,employee:string,unit:string){
 if(s.kind!=='students'||campusOf(s,all)!==campus)return 'Outside campus';
 if(['Withdrawn','Suspended','On hold','On Hold'].includes(s.status)||s.startDate&&s.startDate>date)return 'Inactive or not yet enrolled';
 const hold=transferHold(all,s.id,phase,date);if(hold)return hold;
 if(returningStudent(s,all,date))return supplementalFieldWindows(s,all,campus,date,phase,employee,unit).length?'':'Confirm a supplemental group block or matching '+phase.toLowerCase()+' lesson';
 if(!regularFieldStudent(s,all,date))return 'Review training stage ('+s.status+') before recording training';
 return '';
}
export function crewChange(r:R,old:R|undefined,all:R[],role:string,email:string,now:string){
 const block=(error:string,status=400)=>({error,status});
 const day=fieldClock(now,fieldZone(all,r.campusId)).date;
 if(!['Owner','Regional admin','Campus manager','Instructor'].includes(role))return block('Instructional access required.',403);
 if(r.id!==crewId(r.campusId,r.unitId,r.date)||!all.some(x=>x.kind==='campuses'&&x.id===r.campusId&&x.status==='Active')||!['Yard','Road'].includes(r.phase)||!['Planned','Active','Ended'].includes(r.status))return block('Choose a campus truck and Yard or Road assignment.');
 if(old&&(old.revision!==r.revision||old.unitId!==r.unitId||old.date!==r.date))return block('Reload this truck assignment.',409);
 if(r.date!==day&&!(old?.status==='Active'&&r.status==='Ended'))return block('Use today’s campus date. Prior active groups can only be ended.');
 const staff=all.find(x=>x.id===r.employeeId&&crewStaff(x,r.campusId)),truck=all.find(x=>x.kind==='fleet'&&x.id===r.unitId&&x.campusId===r.campusId);
 if(!truck||!staff&&r.status!=='Ended')return block('Choose a campus truck and active instructor.');
 const owns=(id:string)=>all.some(x=>x.kind==='staff'&&x.id===id&&String(x.email||'').toLowerCase()===email.toLowerCase());
 if(role==='Instructor'&&(!owns(r.employeeId)||old&&!owns(old.employeeId)))return block('Instructors can manage only their own truck assignment.',403);
 if(!Array.isArray(r.studentIds)||r.studentIds.length>60||new Set(r.studentIds).size!==r.studentIds.length||r.studentIds.some((id:any)=>typeof id!=='string'||!all.some(s=>s.id===id&&s.kind==='students'&&campusOf(s,all)===r.campusId)))return block('Select distinct students from this campus.');
 if(r.status==='Ended'&&(!old||old.status!=='Active'||['employeeId','phase','studentIds','roadDriverId','roadNotes'].some(k=>JSON.stringify(r[k])!==JSON.stringify(old[k]))))return block('End the saved active assignment without changing its roster.');
 const switching=old?.status==='Active'&&r.status==='Active'&&r.phase!==old.phase;
 if(r.switchActivity!==undefined&&(!switching||r.switchActivity!==true))return block('Use Switch Activity only on an active assignment changing training type.',409);
 if(switching&&(r.switchActivity!==true||r.employeeId!==old.employeeId||JSON.stringify(r.studentIds)!==JSON.stringify(old.studentIds)||r.roadDriverId||r.roadNotes))return block('Confirm Switch Activity without changing the instructor or roster. Complete the current activity first.',409);
 if(old?.status==='Active'&&(r.status==='Planned'||r.employeeId!==old.employeeId||r.phase!==old.phase&&!switching))return block('End the active assignment before changing instructor or assignment status.',409);
 if(r.status==='Active'){
  if(!r.studentIds.length)return block('Add at least one student to the truck.');
  if(truck.status!=='Ready'||unresolvedVehicleDefects(all,truck.id).length)return block('Truck is not ready or has unresolved defects.',409);
  if(staff!.expiry&&staff!.expiry<day||instructorCredentialWarnings(all,staff!.id,r.campusId,day).length)return block('Instructor credentials require review before starting.',409);
  const conflicting=all.find(x=>x.kind===crewKind&&x.id!==r.id&&x.campusId===r.campusId&&x.status==='Active'&&(x.unitId===r.unitId||x.employeeId===r.employeeId||x.studentIds?.some((id:string)=>r.studentIds.includes(id))));
  if(conflicting)return block('A student, instructor or truck is already assigned to another active truck. End or update that roster first.',409);
 }
 if(all.some(x=>x.kind==='yard-turns'&&x.status==='In progress'&&x.campusId===r.campusId&&((x.unitId===r.unitId&&(r.status!=='Active'||r.phase!=='Yard'||x.employeeId!==r.employeeId||!r.studentIds.includes(x.studentId)))||(r.status==='Active'&&x.unitId!==r.unitId&&(x.employeeId===r.employeeId||r.studentIds.includes(x.studentId))))))return block('Finish conflicting active yard turns before changing this truck assignment.',409);
 if(r.roadDriverId!==undefined&&(typeof r.roadDriverId!=='string'||r.roadDriverId&&!r.studentIds.includes(r.roadDriverId))||r.roadNotes!==undefined&&(typeof r.roadNotes!=='string'||r.roadNotes.length>1000)||r.phase!=='Road'&&(r.roadDriverId||r.roadNotes))return block('Select a current road driver on this roster and notes of up to 1,000 characters.');
 // Preserve actual membership boundaries when students move between operating trucks.
 const joined:Record<string,string>={};
 if(r.status==='Active')for(const sid of r.studentIds)joined[sid]=old?.status==='Active'&&old.studentIds.includes(sid)?old.studentJoinedAt?.[sid]||old.startedAt:now;
 // Rebuild from authorized operational fields only. This never creates student sessions or attendance.
 // A mode switch is a server-timed operational event, never training credit.
 const activitySwitches=[...(old?.activitySwitches||[])];
 if(switching){
  if(activitySwitches.length>=200)return block('Too many activity switches for this truck today. Contact campus management.',409);
  activitySwitches.push({from:old.phase,to:r.phase,previousStartedAt:old.startedAt,at:now,by:email,employeeId:old.employeeId,studentIds:[...old.studentIds],...(old.phase==='Road'?{roadDriverId:old.roadDriverId||'',roadNotes:old.roadNotes||''}:{})});
 }
 const {id,campusId,unitId,date,phase,employeeId,status,studentIds,revision,roadDriverId,roadNotes}=r;
 for(const k of Object.keys(r))delete r[k];
 Object.assign(r,{id,kind:crewKind,name:truck.name+' '+phase+' crew',campusId,unitId,date,phase,employeeId,status,studentIds,revision,...(phase==='Road'?{roadDriverId:roadDriverId||'',roadNotes:roadNotes||''}:{}),startedAt:status==='Active'?(old?.status==='Active'&&!switching?old.startedAt:now):status==='Ended'?old?.startedAt:undefined,endedAt:status==='Ended'?now:undefined,studentJoinedAt:joined,activitySwitches,updatedAt:now,updatedBy:email});
 return null;
}
