import type {RecordData as R} from './training.ts';
import {validCalendarDay} from './group-plan.ts';
import {fieldBlockSlots,groupedStudentDraftProblem,groupedStudentProblem} from './training-dispatch.ts';
import {returningStudent} from './returning-training.ts';
import {transferHold} from './school-transfers.ts';
import {campusClosedFor} from './school-closure.ts';

export const rosterDraftKind='rotation-roster-drafts';
export const rosterDraftId=(campusId:string,date:string)=>'roster-draft:'+campusId+':'+date;
export const publishedRoster=(records:R[],campusId:string,date:string)=>records.filter(r=>r.kind==='rotation-days'&&r.status==='Published'&&r.campusId===campusId&&r.date===date).sort((a,b)=>Number(b.revision||0)-Number(a.revision||0))[0];
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const distinct=(v:any):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&x.length>0)&&new Set(v).size===v.length;
const stamp=(block:any)=>block.start+'–'+block.end;
export type RosterBlock={start:string;end:string;studentIds:string[];conditional?:boolean;confirmationPending?:boolean};
export function rosterDay(records:R[],campusId:string,date:string){
 const prior=publishedRoster(records,campusId,date),saved=records.find(x=>x.kind===rosterDraftKind&&x.id===rosterDraftId(campusId,date));
 const active=saved?.status==='Draft'&&saved.baseRevision===Number(prior?.revision||0)&&saved.baseId===(prior?.id||'')?saved:undefined;
 const source=active||prior;
 return {prior,saved,active,fullDay:[...(Array.isArray(source?.fullDay)?source.fullDay:[]) ] as string[],blocks:(Array.isArray(source?.blocks)?source.blocks:[]) as RosterBlock[]};
}
export function rosterStudentProblem(student:R,records:R[],date:string,supplemental:boolean,publishing=false){
 const issue=publishing?groupedStudentProblem(student,records,date):groupedStudentDraftProblem(student,records,date);
 if(issue)return issue;
 if(returningStudent(student,records,date)!==supplemental)return supplemental?'Choose a returning student for a supplemental block.':'Regular field students belong in the full-day roster.';
 return transferHold(records,student.id,student.status==='Road'?'Road':'Yard',date)||null;
}
export function rosterContentsProblem(row:R,prior:R|undefined,records:R[],asOf:string,publishing:boolean){
 const {campusId,date}=row;
 if(!validCalendarDay(date)||date<asOf||!records.some(r=>r.kind==='campuses'&&r.id===campusId&&r.status==='Active'))return 'Select a current or future active campus day.';
 if(campusClosedFor(records,campusId,date))return 'Campus closed.';
 if(!distinct(row.fullDay)||!Array.isArray(row.blocks)||row.blocks.length>40)return 'Select distinct students and valid training blocks.';
 const oldFull=Array.isArray(prior?.fullDay)?prior.fullDay:[],oldBlocks=Array.isArray(prior?.blocks)?prior.blocks:[];
 const studentIssue=(id:string,supplemental:boolean,existing:boolean)=>{
  // Preserve existing schedule entries when editing an unrelated part of the day.
  // Newly added or moved students must pass current eligibility.
  if(existing)return '';
  const s=records.find(x=>x.kind==='students'&&x.id===id&&x.campusId===campusId);
  if(!s)return 'Student is missing or outside this campus.';
  const issue=rosterStudentProblem(s,records,date,supplemental,publishing);
  return issue?s.name+': '+issue:'';
 };
 for(const id of row.fullDay){const issue=studentIssue(id,false,oldFull.includes(id));if(issue)return issue;}
 const seen=new Set<string>();
 for(const block of row.blocks){
  if(!block||typeof block.start!=='string'||typeof block.end!=='string'||!distinct(block.studentIds)||!block.studentIds.length)return 'Choose students and a valid training time.';
  const key=stamp(block);
  if(seen.has(key))return 'Use one roster per training time.';seen.add(key);
  const previous=oldBlocks.find((b:any)=>stamp(b)===key);
  const unchanged=previous&&same(previous,block);
  if(!unchanged&&(!fieldBlockSlots(records,campusId,date).some(s=>s.start===block.start&&s.end===block.end)||block.studentIds.length>2))return 'Supplemental blocks are two hours outside lunch, with up to two students.';
  if(!unchanged&&Object.keys(block).some(k=>!['start','end','studentIds'].includes(k)))return 'Changed training blocks must use standard confirmed reporting windows.';
  for(const id of block.studentIds){
   if(row.fullDay.includes(id)&&(!unchanged||!oldFull.includes(id)))return 'A student cannot be on the full-day roster and a supplemental block on the same date.';
   const issue=studentIssue(id,true,!!previous?.studentIds?.includes(id)&&!!unchanged);if(issue)return issue;
   if(!unchanged&&records.some(r=>['training-assignments','test-bookings','schedules'].includes(r.kind)&&r.campusId===campusId&&r.date===date&&r.studentId===id&&['Planned','Confirmed','Scheduled'].includes(r.status)&&r.start<block.end&&r.end>block.start&&!(r.kind==='training-assignments'&&r.supplemental===true&&r.start===block.start&&r.end===block.end)))return 'Student has a conflicting lesson or test on '+date+'.';
  }
  if(!unchanged&&row.blocks.some((b:any)=>b!==block&&b.start<block.end&&b.end>block.start))return 'Training blocks cannot overlap. Choose another two-hour time.';
 }
 return '';
}
export function rosterDraftProblem(row:R,old:R|undefined,records:R[],asOf:string){
 const prior=publishedRoster(records,row.campusId,row.date);
 if(row.kind!==rosterDraftKind||row.status!=='Draft'||row.id!==rosterDraftId(row.campusId,row.date)||row.baseId!==(prior?.id||'')||row.baseRevision!==Number(prior?.revision||0))return 'The published roster changed. Refresh and review before saving.';
 if(old&&(old.campusId!==row.campusId||old.date!==row.date||old.revision!==row.revision))return 'The roster draft changed. Refresh before saving.';
 return rosterContentsProblem(row,prior,records,asOf,false);
}
export function rosterPublicationProblem(row:R,old:R|undefined,records:R[],asOf:string){
 const prior=publishedRoster(records,row.campusId,row.date);
 const draft=records.find(r=>r.kind===rosterDraftKind&&r.id===row.rosterDraftId);
 if(!draft||draft.revision!==row.rosterDraftRevision||draft.campusId!==row.campusId||draft.date!==row.date||draft.status!=='Draft'||draft.baseId!==(prior?.id||'')||draft.baseRevision!==Number(prior?.revision||0))return 'Save the current roster draft before publication.';
 if(row.kind!=='rotation-days'||row.status!=='Published'||row.reviewed!==true||row.id!==(prior?.id||'rotation:'+row.campusId+':'+row.date)||Number(row.revision||0)!==Number(prior?.revision||0)||!same(row.fullDay,draft.fullDay)||!same(row.blocks,draft.blocks))return 'Review the exact saved roster before publishing.';
 if(old&&!String(row.reason||'').trim())return 'Give a reason for this roster revision.';
 return rosterContentsProblem(row,prior,records,asOf,true);
}
export function rosterDraftRow(records:R[],campusId:string,date:string,fullDay:string[],blocks:RosterBlock[]):R{
 const {prior,saved}=rosterDay(records,campusId,date);
 return {id:rosterDraftId(campusId,date),kind:rosterDraftKind,name:'Reporting roster draft '+date,status:'Draft',campusId,date,fullDay,blocks,baseId:prior?.id||'',baseRevision:Number(prior?.revision||0),revision:saved?.revision};
}
export function rosterPublishRow(records:R[],draft:R,reason:string):R{
 const prior=publishedRoster(records,draft.campusId,draft.date);
 return {id:prior?.id||'rotation:'+draft.campusId+':'+draft.date,kind:'rotation-days',name:'Training rotation '+draft.date,status:'Published',campusId:draft.campusId,date:draft.date,fullDay:draft.fullDay,blocks:draft.blocks,revision:prior?.revision,reviewed:true,reason,rosterDraftId:draft.id,rosterDraftRevision:draft.revision};
}
