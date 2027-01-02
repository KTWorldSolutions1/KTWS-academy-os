import {regularFieldStudent} from './returning-training.ts';
import type {RecordData as R} from './training.ts';
import {today} from './training.ts';
import {fullDayWindows} from './group-plan.ts';

export function publicationProblem(row:R,old:R|undefined,current:R[],batch:R[]){
 const date=row.date;
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||
  date<today()||row.id!=='rotation:'+row.campusId+':'+date||row.status!=='Published'||row.reviewed!==true)return 'Review a current or future campus day before publication.';
 if(!current.some(x=>x.kind==='campuses'&&x.id===row.campusId&&x.status==='Active'))return 'Select an active campus.';
 if(current.some(x=>x.kind==='closures'&&x.status==='Confirmed'&&x.campusId===row.campusId&&x.startDate<=date&&x.endDate>=date))return 'Campus closed.';
 if(old&&(typeof row.reason!=='string'||!row.reason.trim()))return 'Give a reason for this revision.';
 const ids=row.fullDay;
 if(!Array.isArray(ids)||ids.length!==new Set(ids).size||ids.some(id=>!current.some(x=>x.id===id&&x.kind==='students'&&x.campusId===row.campusId&&regularFieldStudent(x,current,date))))return 'Check full-day roster and student status.';
 const plans=current.filter(x=>x.kind==='training-assignments'&&x.campusId===row.campusId&&x.date===date&&['Confirmed','Planned'].includes(x.status));
 if(plans.some(x=>!current.some(s=>s.kind==='students'&&s.id===x.studentId&&s.campusId===row.campusId&&s.status!=='Withdrawn')))return 'Cancel withdrawn or missing student assignments before publishing.';
 if(!ids.length&&!plans.length&&!old)return 'Select students or plan a lesson first.';
 if(plans.some(x=>x.supplemental&&ids.includes(x.studentId)||!fullDayWindows(current,row.campusId,date).some(([start,end])=>x.start>=start&&x.end<=end)))return 'Separate supplemental students and keep lessons within the two instruction windows.';
 const drafts=plans.filter(x=>x.status==='Planned');
 if(batch.length!==drafts.length+1||drafts.some(x=>!batch.some(y=>y.id===x.id&&y.status==='Confirmed'&&y.revision===x.revision)))return 'The draft set changed. Refresh before publishing.';
 return null;
}
