import type {RecordData as R} from './training.ts';
import {instructionHours} from './training.ts';
import {drivingTimeSummary} from './attendance.ts';
export const transferKind='school-transfers';
export const transferRoles=['Owner','Regional admin','Campus manager'];
export const transferTargets={theory:50,range:50,driving:20,observation:40,night:3};
export const transferChecks={
 roster:'Originating roster and identity reviewed',
 consent:'Student consent / lawful records sharing verified',
 agreement:'Enrollment arrangement and signed school-to-school agreement reviewed',
 permit:'Valid CLP or CDL, class and restrictions checked',
 medical:'Medical eligibility and applicable screening / Clearinghouse requirements reviewed',
 logs:'Original individual logs, theory results and proficiency evidence reviewed',
 tpr:'Origin provider and actual TPR certification status independently checked',
 dmv:'NC DMV Enforcement authorization / written disposition on prior credit and roster requirements',
 insurance:'Insurance, vehicle approval, road-use authorization and instructor licensing confirmed',
 payment:'Payment, cancellation, liability and testing responsibilities agreed'
};
export const providerPaths=['Lone Star delivers both BTW portions','Original provider retains both BTW portions (written arrangement verified)','ELDT already completed (supplemental training only)'];
export const handoffRequest = ['Official roster and original enrollment dates','Signed enrollment agreements and lawful information release','Current driver license / CLP and applicable qualification verification','Individual theory, field, highway driving, observation and dusk-to-dawn logs','Theory final results and range / road proficiency assessments','TPR provider/location and verified theory and BTW status','Written NC DMV disposition on credit, roster and enrollment','School-to-school agreement, insurance and vehicle approvals','Remaining training hours by category and test responsibility'];
const keys=Object.keys(transferTargets) as (keyof typeof transferTargets)[];
const textOk=(v:any,min=1,max=200)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
export function transferHours(r:R,s?:R){
 const road=s?drivingTimeSummary(s):null;
 const local={theory:s?instructionHours(s,'Classroom'):0,range:s?instructionHours(s,'Yard'):0,driving:road?.studentDrivingHours||0,observation:road?.observationHours||0,night:road?.nightDrivingHours||0};
 return keys.map(k=>({key:k,target:transferTargets[k],reported:Number(r.reported?.[k]||0),accepted:['Released','Closed'].includes(r.status)?Number(r.accepted?.[k]||0):0,local:local[k],remaining:Math.max(0,Math.round((transferTargets[k]-(['Released','Closed'].includes(r.status)?Number(r.accepted?.[k]||0):0)-local[k])*100)/100)}));
}
const dateOk=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function transferEarliestCompletion(r:R){if(!dateOk(r.originalStart))return null;const d=new Date(r.originalStart+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+27);return d.toISOString().slice(0,10);}
export function validateTransfer(r:R){
 if(r.kind!==transferKind)return null;
 if(!['Hold','Released','Closed'].includes(r.status)||!textOk(r.campusId)||!textOk(r.studentId)||!textOk(r.originSchool)||!textOk(r.batchRef)||!textOk(r.name))return 'Select a student, NC campus, originating school, case reference and valid status.';
 for(const k of keys){const a=r.reported?.[k],b=r.accepted?.[k];if(typeof a!=='number'||typeof b!=='number'||!Number.isFinite(a)||!Number.isFinite(b)||a<0||a>1000||b<0||b>a||b>transferTargets[k])return 'Reported and accepted hours must be nonnegative; accepted credit cannot exceed documented hours or the state target.';}
 if(r.reported.night>r.reported.driving||r.accepted.night>r.accepted.driving)return 'Night hours must be included in actual highway driving, not added to it.';
 if(Object.keys(r.checks||{}).some(k=>!Object.hasOwn(transferChecks,k)||typeof r.checks[k]!=='boolean'))return 'Invalid handoff checklist.';
 if(r.quotedAmount!==undefined&&(typeof r.quotedAmount!=='number'||!Number.isFinite(r.quotedAmount)||r.quotedAmount<0||r.quotedAmount>1000000))return 'Enter a valid nonnegative per-student quote.';
 if(r.paymentTerms!==undefined&&!textOk(r.paymentTerms,0,500))return 'Keep payment terms under 500 characters.';
 if(r.status==='Released'){
  if(!dateOk(r.originalStart)||!dateOk(r.creditCutoff)||r.originalStart>r.creditCutoff)return 'Enter the original enrollment date and last prior-training date in chronological order.';
  if(!Object.keys(transferChecks).every(k=>r.checks?.[k]===true))return 'Complete the handoff checklist before release.';
  if(!providerPaths.includes(r.providerPath)||!textOk(r.dmvRef,6,500)||!textOk(r.providerRef,6,500)||!textOk(r.agreementRef,6,500)||!textOk(r.creditCutoff,10,10)||!/^\d{4}-\d{2}-\d{2}$/.test(r.creditCutoff)||Number.isNaN(Date.parse(r.creditCutoff+'T12:00:00Z'))||new Date(r.creditCutoff+'T12:00:00Z').toISOString().slice(0,10)!==r.creditCutoff)return 'Written DMV disposition, provider evidence, agreement reference and last prior-training date are required.';
 }
 if(r.notes!==undefined&&!textOk(r.notes,0,2000))return 'Keep notes under 2,000 characters.';
 return null;
}
export function transferChange(r:R,old:R|undefined,all:R[],actor:string,now:string){
 if(r.kind!==transferKind)return null;
 const bad=validateTransfer(r);if(bad)return bad;
 const student=all.find(x=>x.kind==='students'&&x.id===r.studentId&&x.campusId===r.campusId);
 const campus=all.find(x=>x.kind==='campuses'&&x.id===r.campusId&&x.status==='Active');
 if(!student||!campus||!(/^(NC|North Carolina)$/i.test(String(campus.state||''))||/greensboro/i.test(campus.name)))return 'Select an active North Carolina campus and a student from that campus.';
 if(!/class\s*a/i.test(student.program||''))return 'This workflow is for NC Class A students only.';
 if(old&&(old.studentId!==r.studentId||old.campusId!==r.campusId||old.kind!==r.kind))return 'Transfer student and campus are fixed.';
 if(all.some(x=>x.kind===transferKind&&x.studentId===r.studentId&&x.id!==r.id))return 'This student already has a transfer case; review the existing case.';
 if(r.status==='Closed'&&old?.status!=='Released'&&old?.status!=='Closed')return 'Release the case before closing it.';
 if(r.status==='Closed'&&old?.status==='Released'&&transferHours(old,student).some(x=>x.remaining>0))return 'Remaining instructional hours need review before closing.';
 if(r.status==='Closed'&&old?.status==='Released'){const earliest=transferEarliestCompletion(old);if(!earliest||now.slice(0,10)<earliest)return 'The original enrollment date and four-calendar-week minimum need review before closure.';if(!textOk(r.closeoutRef,6,500))return 'Enter a reviewed final log / handoff evidence reference before closure.';}
 if(r.status==='Released'){
  if(r.creditCutoff>now.slice(0,10))return 'Prior-training cutoff cannot be in the future.';
  if((student.sessions||[]).some((x:any)=>x.date<=r.creditCutoff&&Number(x.hours)>0))return 'Prior training date overlaps local session history; reconcile duplicate hours before release.';
 }
 // Allow returning to Hold for correction; do not allow a closed case to silently be rewritten.
 if(old?.status==='Closed')return 'Closed cases are retained for audit; contact management for a documented correction.';
 if(r.status==='Closed'&&old&&JSON.stringify([r.reported,r.accepted,r.checks,r.providerPath,r.dmvRef,r.providerRef,r.agreementRef,r.creditCutoff,r.originalStart,r.quotedAmount,r.paymentTerms])!==JSON.stringify([old.reported,old.accepted,old.checks,old.providerPath,old.dmvRef,old.providerRef,old.agreementRef,old.creditCutoff,old.originalStart,old.quotedAmount,old.paymentTerms]))return 'Do not change released evidence when closing a case.';
 r.reviewedBy=actor;r.reviewedAt=now;
 return null;
}
export function transferHold(all:R[],studentId:string,phase:string,date?:string){
 const r=all.find(x=>x.kind===transferKind&&x.studentId===studentId);
 if(!r||!['Yard','Road'].includes(phase))return null;
 if(r.status!=='Released')return 'Inter-school transfer is not released for practical training. Management must review the handoff.';
 if(date&&r.creditCutoff&&date<=r.creditCutoff)return 'Training date overlaps the approved prior-credit period; do not duplicate source hours.';
 if(r.providerPath===providerPaths[1])return 'Original provider retains training responsibility; do not log this as Lone Star instruction under this transfer arrangement.';
 return null;
}
export function transferTprHold(all:R[],studentId:string,area:string){
 const r=all.find(x=>x.kind===transferKind&&x.studentId===studentId);
 if(!r)return null;
 if(r.status!=='Released'&&r.status!=='Closed')return 'Transfer is on hold; do not certify.';
 if(area==='Theory')return 'Transfer theory is not automatically certifiable by Lone Star; verify with the original provider and use the authorized process.';
 if(r.providerPath!==providerPaths[0])return 'Do not submit duplicate or split BTW certification for an inter-school transfer.';
 return 'Inter-school BTW certification requires a separate verified same-provider completion review; automated submission is disabled for these cases.';
}
export function transferCapacity(students:number,trucks:number,instructors:number,approvedFour=false){
 const simultaneous=Math.min(trucks,instructors);const seats=simultaneous*(approvedFour?4:3);
 return {simultaneous,seats,rotations:seats?Math.ceil(students/seats):null};
}
