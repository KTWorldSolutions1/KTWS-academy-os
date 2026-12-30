import type {RecordData as R} from './training.ts';
import {activeSessions} from './training.ts';
import {attendanceTotals} from './attendance.ts';

export const paperTrainingKind='paper-training-summaries';
export const paperHourFields=['classroom','field','highwayDriving','highwayObservation','other','nightDriving'] as const;
export const paperHourLabels={classroom:'Classroom',field:'Field / yard (incl. pre-trip and yard observation)',highwayDriving:'Highway driving',highwayObservation:'Highway observation',other:'Other training',nightDriving:'Night driving (included in highway driving)'};
export const paperTrainingRoles=['Owner','Campus manager'];
const round=(n:number)=>Math.round(n*100)/100;
const dateOK=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function paperTrainingTotal(hours:any){return round(paperHourFields.filter(k=>k!=='nightDriving').reduce((n,k)=>n+Number(hours?.[k]||0),0))}
export function paperTrainingFor(student:R,records:R[]){
 const rows=records.filter(r=>r.kind===paperTrainingKind&&r.studentId===student.id&&r.campusId===student.campusId&&r.status==='Approved paper summary');
 return rows.find(r=>!rows.some(x=>x.supersedes===r.id));
}
export function paperTrainingProblem(r:R,old:R|undefined,records:R[],batch:R[],role:string,day:string){
 if(r.kind!==paperTrainingKind)return '';
 const s=records.find(x=>x.kind==='students'&&x.id===r.studentId&&x.campusId===r.campusId);
 if(!paperTrainingRoles.includes(role)||!s||!s.campusId)return 'A manager must select a student in the authorized campus.';
 if(old||r.status!=='Approved paper summary'||r.confirm!==true)return 'Approve a new paper summary after reviewing the source; previous summaries are immutable.';
 if(batch.filter(x=>x.kind===paperTrainingKind&&x.studentId===s.id).length!==1)return 'Submit one cumulative paper summary per student per batch.';
 const prior=paperTrainingFor(s,records);
 if((prior?.id||'')!==(r.supersedes||'')||prior&&r.through<prior.through)return 'Reload the latest summary; use the same or a later cutoff. A new summary supersedes, never adds to, the old one.';
 if(!dateOK(s.startDate)||r.from!==s.startDate||!dateOK(r.through)||r.through<r.from||r.through>day)return 'Use the actual enrollment start and a historical cutoff through today.';
 if(typeof r.reference!=='string'||r.reference.trim().length<5||r.reference.length>500)return 'Identify the original student paper register, folder or summary sheet.';
 if(!r.hours||paperHourFields.some(k=>typeof r.hours[k]!=='number'||!Number.isFinite(r.hours[k])||r.hours[k]<0||Math.abs(round(r.hours[k])-r.hours[k])>0.000001))return 'Enter each actual cumulative category explicitly (zero only if documented as zero; maximum two decimal places).';
 if(r.hours.nightDriving>r.hours.highwayDriving)return 'Night driving is a subset of highway driving, not additional attendance.';
 const days=(Date.parse(r.through)-Date.parse(r.from))/86400000+1;
 if(paperTrainingTotal(r.hours)>days*12)return 'The reported total exceeds 12 hours per calendar day in the selected period. Review the source and cutoff.';
 return '';
}
export function paperTrainingRecord(r:R,now:string,actor:string):R{
 return {id:r.id,kind:paperTrainingKind,name:'Approved historical paper training summary',status:'Approved paper summary',studentId:r.studentId,campusId:r.campusId,from:r.from,through:r.through,hours:Object.fromEntries(paperHourFields.map(k=>[k,r.hours[k]])),reference:r.reference.trim(),supersedes:r.supersedes||'',approvedAt:now,approvedBy:actor};
}
export function paperTrainingComparison(s:R,records:R[]){
 const paper=paperTrainingFor(s,records);if(!paper)return null;
 const sessions=activeSessions(s);
 const datedThrough=attendanceTotals({...s,sessions:sessions.filter(x=>x.date>=paper.from&&x.date<=paper.through)}).attendance;
 const later=attendanceTotals({...s,sessions:sessions.filter(x=>x.date>paper.through)}).attendance;
 const total=paperTrainingTotal(paper.hours);
 return {paper,total,datedThrough,later,combined:round(total+later)};
}
