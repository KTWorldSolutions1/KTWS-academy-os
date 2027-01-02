import type {RecordData as R} from './training.ts';
import {dispatchRecordProblem,fieldBlockSlots,groupedStudentDraftProblem,groupedStudentProblem,validateTrainingDispatch} from './training-dispatch.ts';
import {returningStudent} from './returning-training.ts';
import {studentGroupWindows} from './group-plan.ts';

export type BlockRequest={campusId:string;dates:string[];studentIds:string[];employeeId:string;unitId:string;phase:'Yard'|'Road';objective:string;supplemental:boolean;start?:string;maxStudents:number;mode:'repeat'|'auto'};
export type StudentRosterFilter='all'|'returning'|'regular';
export function scheduleRoster(all:R[],campusId:string,date:string,query='',filter:StudentRosterFilter='all',cohort=''){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return all.filter(s=>s.kind==='students'&&s.campusId===campusId).map(s=>{
  const returning=returningStudent(s,all,date);
  const draftProblem=groupedStudentDraftProblem(s,all,date);
  const publishProblem=groupedStudentProblem(s,all,date);
  const klass=all.find(r=>r.kind==='classes'&&r.id===s.classId&&r.campusId===campusId);
  const cohortName=String(s.cohort||klass?.name||s.startDate||'');
  const haystack=[s.name,s.studentNumber,s.id,s.status,cohortName,klass?.name,klass?.startDate,s.startDate].filter(Boolean).join(' ').toLowerCase();
  return {student:s,returning,draftProblem,publishProblem,cohort:cohortName,haystack};
 }).filter(x=>terms.length?terms.every(t=>x.haystack.includes(t)):
  (filter==='all'||(filter==='returning'?x.returning:!x.returning&&!x.draftProblem))&&(!cohort||x.cohort===cohort))
 .sort((a,b)=>Number(!!a.draftProblem)-Number(!!b.draftProblem)||a.student.name.localeCompare(b.student.name));
}
export const blockKey=(r:R)=>r.trainingGroupId||r.id;
export function groupScheduleRows(rows:R[]){
 const groups=new Map<string,R[]>();
 for(const r of rows.filter(x=>x.kind==='training-assignments'&&x.status!=='Cancelled')){
  const key=blockKey(r);groups.set(key,[...(groups.get(key)||[]),r]);
 }
 return [...groups.values()].sort((a,b)=>(a[0].date+a[0].start).localeCompare(b[0].date+b[0].start));
}
export function checkBlockRows(rows:R[],all:R[],role:string,today:string){
 const combined=[...all.filter(x=>!rows.some(r=>r.id===x.id)),...rows];
 for(const r of rows){
  const student=combined.find(s=>s.kind==='students'&&s.id===r.studentId);
  if(student&&r.status!=='Cancelled'&&r.supplemental&&studentGroupWindows(student,combined,r.date).some(w=>w.date===r.date&&w.start<r.end&&w.end>r.start&&(w.label==='Full-day group'||w.start!==r.start||w.end!==r.end)))return student.name+': overlaps an existing published group window.';
  const issue=validateTrainingDispatch(r)||dispatchRecordProblem(r,combined,role,today)?.error;
  if(issue)return (student?.name||'Training block')+': '+issue;
 }
 return '';
}
export function planTrainingBlocks(req:BlockRequest,all:R[],role:string,today:string,makeId=()=>crypto.randomUUID()){
 const rows:R[]=[],issues:string[]=[],pending=[...new Set(req.studentIds)];
 const limit=Math.min(req.supplemental?2:4,Math.max(1,Math.trunc(req.maxStudents)||1));
 const dates=[...new Set(req.dates)].sort().filter(d=>d>=today);
 if(!dates.length||!pending.length||req.objective.trim().length<4||req.objective.length>500)return {rows,issues:['Choose dates, students and a clear lesson goal.'],unscheduled:pending};
 if(req.mode==='repeat'&&pending.length>limit)return {rows,issues:['Select at most '+limit+' students for one repeated block.'],unscheduled:pending};
 const staff=all.filter(x=>x.kind==='staff'&&x.status==='Active'&&x.campusIds?.includes(req.campusId)&&['Instructor','Campus manager'].includes(x.accessRole)&&(!req.employeeId||x.id===req.employeeId));
 const trucks=all.filter(x=>x.kind==='fleet'&&x.campusId===req.campusId&&x.status==='Ready'&&(!req.unitId||x.id===req.unitId));
 const valid=pending.filter(id=>{
  const s=all.find(x=>x.kind==='students'&&x.id===id&&x.campusId===req.campusId);
  if(!s){issues.push('Student not found at this campus: '+id);return false;}
  if(returningStudent(s,all,dates[0])!==req.supplemental){issues.push(s.name+': choose the correct regular or returning roster.');return false;}
  const problem=groupedStudentDraftProblem(s,all,dates[0]);if(problem){issues.push(s.name+': '+problem);return false;}
  return true;
 });
 const remaining=[...valid];
 const assigned=new Set<string>();
 if(!staff.length||!trucks.length)return {rows,issues:[...issues,'No matching active instructor and ready truck.'],unscheduled:pending};
 for(const date of dates){
  const slots=fieldBlockSlots(all,req.campusId,date).filter(x=>!req.start||x.start===req.start);
  let repeatSaved=false,reason='';
  for(const slot of slots){
   for(const employee of staff)for(const unit of trucks){
    if(req.mode==='repeat'&&repeatSaved||req.mode==='auto'&&!remaining.length)continue;
    const candidates=req.mode==='repeat'?valid:remaining;
    const group=makeId(),batch:R[]=[];
    for(const sid of candidates){
     if(batch.length>=limit)break;
     const student=all.find(s=>s.id===sid)!;
     const row:R={id:makeId(),kind:'training-assignments',name:student.name+' · '+req.phase+' training',status:'Planned',campusId:req.campusId,studentId:sid,employeeId:employee.id,unitId:unit.id,date,start:slot.start,end:slot.end,phase:req.phase,lessonObjective:req.objective.trim(),supplemental:req.supplemental,trainingGroupId:group};
     const problem=checkBlockRows([...batch,row],[...all,...rows],role,today);
     if(problem){reason=problem;if(req.mode==='repeat')break;continue;}
     batch.push(row);
    }
    if(!batch.length||req.mode==='repeat'&&batch.length!==pending.length)continue;
    if(rows.length+batch.length>60){issues.push('Draft limit reached: save up to 60 student assignments at a time.');return {rows,issues,unscheduled:pending.filter(id=>!assigned.has(id))};}
    rows.push(...batch);repeatSaved=true;
    for(const row of batch){assigned.add(row.studentId);const idx=remaining.indexOf(row.studentId);if(idx>=0)remaining.splice(idx,1);}
   }
  }
  if(req.mode==='repeat'&&!repeatSaved)issues.push(date+': '+(reason||'No matching block or resource available.'));
 }
 const unscheduled=pending.filter(id=>!assigned.has(id));
 if(unscheduled.length)issues.push('Some students could not be assigned with the selected dates, resources and restrictions.');
 return {rows,issues,unscheduled};
}
export function moveTrainingBlock(group:R[],date:string,start:string,all:R[],role:string,today:string,makeId=()=>crypto.randomUUID()){
 if(!group.length||group.some(r=>!['Planned','Confirmed'].includes(r.status)))return {rows:[] as R[],error:'Completed training is permanent history.'};
 const slot=fieldBlockSlots(all,group[0].campusId,date).find(s=>s.start===start);
 if(!slot||date<today)return {rows:[] as R[],error:'Choose a current or future two-hour training block outside lunch.'};
 const confirmed=group.some(r=>r.status==='Confirmed');
 const uid=makeId(),rows:R[]=confirmed?[...group.map(r=>({...r,status:'Cancelled'})),...group.map(r=>{const {revision,replacesId,completedAt,completedBy,...rest}=r;return {...rest,id:makeId(),status:'Planned',date,start,end:slot.end,trainingGroupId:uid,replacesId:r.id};})]:group.map(r=>({...r,date,start,end:slot.end}));
 const error=checkBlockRows(rows,all,role,today);
 return {rows,error};
}
export function publishedWeekMessages(rows:R[],students:R[],all:R[]=rows){
 const groups=new Map<string,R[]>();
 for(const r of rows.filter(x=>x.kind==='training-assignments'&&x.status==='Confirmed')){
  groups.set(r.studentId,[...(groups.get(r.studentId)||[]),r]);
 }
 const days=new Set(rows.filter(r=>r.kind==='rotation-days'&&r.status==='Published').map(r=>r.date));
 return students.map(s=>{
  const entries=[...(groups.get(s.id)||[]).map(r=>({date:r.date,start:r.start,end:r.end,label:r.phase})),...studentGroupWindows(s,all,'0000-01-01').filter(w=>days.has(w.date)&&!w.label.startsWith('Conditional')&&w.label!=='Confirmation pending').map(w=>({...w,label:w.label==='Full-day group'?'Full-day training':'Supplemental training'}))];
  // A reporting window takes precedence over a matching truck assignment in the notification.
  const unique=new Map(entries.map(w=>[w.date+'|'+w.start+'|'+w.end,w]));
  const windows=[...unique.values()].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  return {studentId:s.id,name:s.name,body:windows.length?'Hi '+s.name.split(' ')[0]+', your Academy training schedule is:\n'+windows.map(w=>w.date+' '+w.start+'–'+w.end+' '+w.label).join('\n')+'\nPlease report as scheduled and check your student portal for updates. Contact the campus if you cannot attend.':''};
 }).filter(m=>m.body);
}
