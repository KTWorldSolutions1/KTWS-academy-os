import type {RecordData as R} from './training.ts';
export const historicalTheoryKind='theory-history';
export function historicalTheoryFor(student:R,records:R[]){return records.find(r=>r.kind===historicalTheoryKind&&r.status==='Manager attested'&&r.campusId===student.campusId&&r.studentIds?.includes(student.id));}

export const historyCategories=['School graduation certificate','DMV exam passed','CDL issued','TPR theory receipt','TPR behind-the-wheel receipt','Classroom instruction','Range instruction','Road instruction','Instructor evaluation','Completed program'] as const;
export const assessmentSources=['Paper examination','PoliSchool examination','External examination','Instructor examination register'];
export function historicalFacts(s:R,records:R[]){
 return records.filter(r=>r.kind==='academic-review'&&r.status==='Verified source'&&r.campusId===s.campusId&&r.studentId===s.id);
}
export function practiceCount(h?:R){
 const counts=Object.values(h?.practiceTests||{});
 return counts.length&&counts.every(n=>Number.isInteger(n)&&Number(n)>=0)?counts.reduce<number>((n,v)=>n+Number(v),0):null;
}
export function validHistoricalDate(d:any,s:R,day:string){
 return typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d<=day&&(!s.startDate||d>=s.startDate)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
}
export function academicReviewIssue(r:R,rows:R[],role:string,day:string){
 const s=rows.find(x=>x.kind==='students'&&x.id===r.studentId&&x.campusId===r.campusId);
 if(!s||!['Owner','Regional admin','Campus manager'].includes(role)||!historicalTheoryFor(s,rows))return 'An authorized manager and a historical cohort record at this campus are required.';
 const index=historyCategories.indexOf(r.category);
 if(index<0||r.id!=='academic:'+s.id+':'+index||r.status!=='Verified source'||r.confirm!==true)return 'Select a source category and confirm that you reviewed the original.';
 if(rows.some(x=>x.id===r.id)||historicalFacts(s,rows).some(x=>x.category===r.category))return 'This evidence is already recorded. Do not duplicate it.';
 if(!validHistoricalDate(r.date,s,day)||typeof r.reference!=='string'||r.reference.trim().length<4||r.reference.length>180)return 'Use the original date and an auditable source reference.';
 if(!s.documents?.some((x:any)=>x.key&&x.key===r.documentKey))return 'Attach the original to this student before confirming the record.';
 return '';
}
export function historicalExamIssue(s:R,old:R|undefined,rows:R[],role:string,day:string){
 const incoming=(s.assessments||[]).slice(old?.assessments?.length||0);
 const historical=incoming.filter((a:any)=>a.historical===true||assessmentSources.includes(a.source));
 if(!historical.length)return '';
 const a=historical[0];
 if(!old||!historicalTheoryFor(old,rows)||!['Instructor','Campus manager'].includes(role))return 'A historical record and instructor review are required.';
 if(incoming.length!==1||old.theorySignoff||old.assessments?.some((x:any)=>x.type==='Theory final')||s.theorySignoff)return 'Review existing evidence first. Record an assessment separately from completion.';
 if(a.type!=='Theory final'||a.historical!==true||!assessmentSources.includes(a.source)||!validHistoricalDate(a.date,old,day)||typeof a.reference!=='string'||a.reference.trim().length<4||a.reference.length>180||typeof a.score!=='number'||!Number.isFinite(a.score)||a.score<0||a.score>100||a.confirm!==true)return 'Use the documented final score, original examination date, source and reference. Course averages and practice results are insufficient.';
 return '';
}
