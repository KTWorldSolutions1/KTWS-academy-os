import {activeSessions,instructionHours,validateRecord,preserveHistory,today,type RecordData as R} from './training.ts';
export type ReconciliationChoice={attendance:'Skip'|'Present'|'Absent'|'Excused';mood?:string;notes?:string};
export type ReconciliationInput={from:string;to:string;instructor:string;source:string;rangeHours:number;observationHours:number;moveToYard:boolean;phase?:'Classroom'|'Yard';choices:Record<string,ReconciliationChoice>};
export function reconcileAttendance(students:R[],input:ReconciliationInput,now=new Date().toISOString(),lastDay=today()){
 const {from,to,instructor,source,rangeHours,observationHours}=input;
 const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 if(!validDate(from)||!validDate(to)||from>to||to>lastDay)throw Error('Choose completed dates in order.');
 const days:string[]=[];for(let t=Date.parse(from+'T12:00:00Z');t<=Date.parse(to+'T12:00:00Z');t+=86400000)days.push(new Date(t).toISOString().slice(0,10));
 if(days.length>31)throw Error('Reconcile at most 31 days at a time.');
 if(!instructor.trim()||source.trim().length<20)throw Error('Enter the confirming instructor and a source / correction reason of at least 20 characters.');
 if(![rangeHours,observationHours].every(n=>Number.isFinite(n)&&n>=0)||rangeHours+observationHours>12)throw Error('Enter nonnegative hours totaling at most 12 per attended day.');
 const phase=input.phase||'Yard';
 if(!['Classroom','Yard'].includes(phase))throw Error('Choose Classroom or Yard.');
 if(phase==='Classroom'&&observationHours!==0)throw Error('Classroom reconciliation does not credit yard observation.');
 const changes:R[]=[];
 for(const student of students){
  const choice=input.choices[student.id];if(!choice||choice.attendance==='Skip')continue;
  if(!['Present','Absent','Excused'].includes(choice.attendance))throw Error('Invalid attendance choice.');
  if(choice.mood&&!['green','yellow','red'].includes(choice.mood))throw Error('Invalid progress rating.');
  if(choice.attendance==='Present'&&rangeHours+observationHours<=0)throw Error('Enter confirmed attended hours.');
  if(choice.mood==='red'&&!choice.notes?.trim())throw Error('Add an individualized intervention note.');
  let sessions=[...(student.sessions||[])];
  for(const date of days){
   const old=activeSessions(student).filter((s:any)=>s.date===date);
   if(choice.attendance==='Present'&&old.some((s:any)=>['Absent','Excused'].includes(s.attendance)))throw Error(student.name+' has an absence on '+date+'. Preserve it and reconcile that date separately.');
   if(old.some((s:any)=>s.phase!==phase||s.start||s.end||s.studentOperatedVehicle))throw Error(student.name+' has a different phase or timed evidence on '+date+'. Review individual sessions instead of replacing the day.');
   if(old.some((s:any)=>!s.id))throw Error(student.name+' has legacy entries on '+date+' requiring individual review.');
   const base={date,instructor:instructor.trim(),createdAt:now,reconciliationSource:source.trim(),timeBasis:'Instructor-confirmed daily totals; exact session times not supplied'};
   for(const entry of old)sessions.push({...base,id:crypto.randomUUID(),phase:entry.phase,attendance:'Voided',hours:0,mode:entry.mode,correctionOf:entry.id,correctionReason:source.trim()});
   const absent=choice.attendance!=='Present';
   const notes=[source.trim(),choice.notes?.trim()].filter(Boolean).join('\n');
   if(absent)sessions.push({...base,id:crypto.randomUUID(),phase,attendance:choice.attendance,hours:0,mode:'Instruction',notes,studentOperatedVehicle:false});
   else for(const [mode,hours] of [['Instruction',rangeHours],['Observation',observationHours]] as const){if(hours>0)sessions.push({...base,id:crypto.randomUUID(),phase,attendance:'Present',hours,mode,mood:choice.mood||undefined,notes,studentOperatedVehicle:false});}
  }
  const next={...student,status:choice.attendance==='Present'&&input.moveToYard&&phase==='Yard'?'Yard':student.status,sessions};
  if(phase==='Classroom'&&choice.attendance==='Present'&&instructionHours(next,'Classroom')>Number(student.targetTheory||50))throw Error(student.name+' would exceed the planned classroom-hour cap. Review original records.');
  const error=preserveHistory(student,next)||validateRecord(next);if(error)throw Error(student.name+': '+error);
  changes.push(next);
 }
 if(!changes.length)throw Error('Select at least one student.');
 return changes;
}

/** Direct entry never invokes the replacement behavior of historical reconciliation. */
export function confirmedRosterEntry(student:R,date:string,phase:string,draft:any,instructor:string,lastDay:string){
 if(activeSessions(student).some((r:any)=>r.date===date))throw Error(student.name+' already has attendance that day. Use Corrections to review the originals.');
 if(!['Classroom','Yard'].includes(phase)||draft.attendance!=='Present'||draft.mode==='Student driving'||draft.nightDrivingHours>0||draft.appendSession)throw Error('Use timed entries for driving, partial days or separate sessions.');
 if(!draft.unrated&&!draft.mood)throw Error('Choose a rating or Attendance only for '+student.name+'.');
 if(phase==='Classroom'&&draft.mode==='Observation')throw Error('Use a timed entry for classroom observation.');
 const amount=Number(draft.confirmedHours);
 if(!Number.isFinite(amount)||amount<=0||amount>12)throw Error('Enter confirmed hours above zero and at most 12.');
 const observation=draft.mode==='Observation';
 const [next]=reconcileAttendance([student],{from:date,to:date,phase:phase as 'Yard'|'Classroom',instructor,
  source:draft.hourSource||'',rangeHours:observation?0:amount,observationHours:observation?amount:0,moveToYard:false,
  choices:{[student.id]:{attendance:'Present',mood:draft.unrated?undefined:draft.mood,notes:draft.notes}}},new Date().toISOString(),lastDay);
 const entry=next.sessions.at(-1);
 return {...next,sessions:[...(student.sessions||[]),{...entry,skill:draft.skill||''}]};
}
