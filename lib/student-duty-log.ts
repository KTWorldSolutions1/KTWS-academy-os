import {returningStudent} from './returning-training.ts';
import type {RecordData as R} from './training.ts';
import {studentGroupWindows,fullDayWindows,validCalendarDay} from './group-plan.ts';
import {fieldZone,fieldClock} from './field-time.ts';
export const dutyKind='student-duty-days';
export const dutyId=(campus:string,student:string,date:string)=>`student-duty:${campus}:${student}:${date}`;
/** Planned windows only, never recorded instructional time. Full-day Greensboro schedule has lunch noon–1. */
export function dutyWindows(student:R,records:R[],date:string){
 if(records.some(r=>r.kind==='closures'&&r.status==='Confirmed'&&r.campusId===student.campusId&&r.startDate<=date&&date<=r.endDate))return [];
 const windows=studentGroupWindows(student,records,date).filter(w=>w.date===date);
 const full=windows.some(w=>w.label==='Full-day group');
 const supplemental=windows.filter(w=>w.label==='Supplemental group');
 if(!full&&windows.length)return supplemental.map(w=>({start:w.start,end:w.end,activity:'On duty (scheduled)'}));
 if(!full&&(returningStudent(student,records,date)||['Graduated','Withdrawn','Suspended','On hold','On Hold','Enrollment pending'].includes(student.status)))return [];
 const [am,pm]=fullDayWindows(records,student.campusId,date);return [{start:am[0],end:am[1],activity:'On duty (scheduled)'},{start:am[1],end:pm[0],activity:'Lunch / off duty'},{start:pm[0],end:pm[1],activity:'On duty (scheduled)'}];
}
export function dutyChange(r:R,old:R|undefined,records:R[],role:string,actor:string,now:string){
 const s=records.find(x=>x.kind==='students'&&x.id===r.studentId&&x.campusId===r.campusId);
 if(!s||!validCalendarDay(r.date)||r.id!==dutyId(r.campusId,r.studentId,r.date)||!['Owner','Regional admin','Campus manager','Instructor'].includes(role))throw Error('Choose a student in your training campus.');
 const current=fieldClock(now,fieldZone(records,r.campusId)).date;
 if(old){if(r.status!=='Voided'||old.status!=='Present'||!['Owner','Campus manager'].includes(role)||String(r.reason||'').trim().length<10)throw Error('Only management may void a check-in with a documented reason.');return {...old,status:'Voided',voidedAt:now,voidedBy:actor,reason:String(r.reason).trim().slice(0,1000)};}
 const management=['Owner','Regional admin','Campus manager'].includes(role);
 const reconciliationSource=String(r.reconciliationSource||'').trim();
 const historical=r.date<current&&management&&reconciliationSource.length>=20;
 const legacyHold=['On hold','On Hold'].includes(s.status);
 const held=s.holdStatus?s.holdStatus==='On Hold':legacyHold;
 const inactive=s.operationalStatus?['Inactive','Suspended'].includes(s.operationalStatus):['Withdrawn','Suspended'].includes(s.status);
 const graduated=s.academicStatus?s.academicStatus==='Graduated':s.status==='Graduated';
 const supplemental=typeof s.supplementalTrainingEligible==='boolean'?s.supplementalTrainingEligible:graduated&&!held;
 const manuallyEligibleGraduate=graduated&&supplemental&&!held&&!inactive;
 const windows=dutyWindows(s,records,r.date);
 if(r.status!=='Present'||r.date>current||r.date<current&&!historical||s.startDate&&s.startDate>r.date||(!windows.length&&!(historical&&manuallyEligibleGraduate))||held||inactive||s.academicStatus==='Withdrawn'||s.status==='Enrollment pending')throw Error('Only an eligible student may be checked in. Historical presence requires management confirmation and a source note.');
 if(r.date===current)return {id:r.id,kind:dutyKind,name:'Daily presence check-in',campusId:r.campusId,studentId:r.studentId,date:r.date,status:'Present',windows,checkedAt:now,checkedBy:actor,employeeId:r.employeeId||undefined};
 return {id:r.id,kind:dutyKind,name:'Management-reconciled student presence',campusId:r.campusId,studentId:r.studentId,date:r.date,status:'Present',windows,reconciliationSource,recordedAt:now,recordedBy:actor};
}
