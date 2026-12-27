import {studentLifecycle} from './student-lifecycle.ts';
import type {RecordData as R} from './training.ts';

// School recognition can coexist with a preserved field phase. It proves neither licensure nor TPR.
export function returningStudent(student:R,records:R[],date:string){
 const life=studentLifecycle(student,records);
 if(life.paused||life.school==='Reopened for correction')return false;
 if(life.school==='Graduated')return true;
 return student.status!=='Withdrawn'&&(student.status==='Graduated'||records.some(x=>x.kind==='academic-review'&&x.category==='School graduation certificate'&&x.status==='Verified source'&&x.studentId===student.id&&x.campusId===student.campusId&&x.date<date)||records.some(x=>
  x.kind==='ceremony-recognition'&&x.status==='Recognized'&&x.campusId===student.campusId&&
  x.ceremonyDate<date&&Array.isArray(x.studentIds)&&x.studentIds.includes(student.id)));
}
export function regularFieldStudent(student:R,records:R[],date:string){
 return student.kind==='students'&&['Yard','Road'].includes(student.status)&&!returningStudent(student,records,date);
}
