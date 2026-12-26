import type {RecordData as R} from './training.ts';
import {validCalendarDay} from './group-plan.ts';
import {appointmentConflict} from './admissions.ts';

export const contactMethods=['Call review','Email draft','SMS draft','Application review','Funding review'];
type Step={offset:number;method:string};
export function sequenceSteps(raw:string):Step[]|null{
 if(typeof raw!=='string'||raw.length>120)return null;
 const steps=raw.split(',').map(part=>{
  const [offset,...words]=part.trim().split(/\s+/);
  return {offset:/^\d{1,2}$/.test(offset)?Number(offset):-1,method:contactMethods.find(m=>m.toLowerCase()===words.join(' ').toLowerCase())||''};
 });
 if(steps.length<2||steps.length>5||steps.some((s,i)=>!s.method||s.offset>90||s.offset<0||i===0&&s.offset!==0||i>0&&s.offset<=steps[i-1].offset))return null;
 return steps;
}
export function planRecruitment(kind:'visit'|'sequence',lead:R,staff:R,fields:R,rows:R[],day:string,token:string){
 const fail=(error:string)=>({error});
 const campusId=lead.campusId;
 if(!campusId||lead.kind!=='leads'||['Closed','Enrolled'].includes(lead.status)||staff.kind!=='staff'||staff.status!=='Active'||!staff.campusIds?.includes(campusId))return fail('Select an active inquiry and campus employee.');
 if(!validCalendarDay(fields.deadline)||fields.deadline<day)return fail('Choose a current or future date.');
 const shared={campusId,personId:lead.id,assignedTo:staff.id,owner:staff.name};
 if(kind==='visit'){
  if(![fields.start,fields.end].every(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x))||fields.start>=fields.end)return fail('Choose valid start and end times.');
  const visit={...shared,id:token,ownerId:staff.id,kind:'appointments',admissionVisit:true,status:'Scheduled',type:'Tour',name:lead.name+' — admissions visit',date:fields.deadline,start:fields.start,end:fields.end,room:fields.room?.trim()||''};
  if(appointmentConflict(rows,visit))return fail('This time conflicts with a booking. Choose another slot.');
  return {items:[visit],preview:visit.date+' · '+visit.start+'–'+visit.end+' · '+staff.name};
 }
 const steps=sequenceSteps(fields.steps);
 if(!steps)return fail('Enter two to five increasing day offsets, starting at zero, up to day 90.');
 if(rows.some(x=>x.kind==='tasks'&&(x.personId===lead.id||x.leadId===lead.id)&&!['Cancelled','Complete','Completed'].includes(x.status)))return fail('Review existing open tasks for this inquiry before scheduling a sequence.');
 const items=steps.map((s,i)=>{
  const date=new Date(fields.deadline+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+s.offset);
  return {...shared,id:i?token+'-'+i:token,kind:'tasks',name:s.method+' · '+lead.name,status:'Open',priority:'Normal',due:date.toISOString().slice(0,10),sequenceId:token,sequenceStep:i+1,operationsCase:true,category:'General follow-up',signalKey:lead.id+':sales'+(i?':'+i:''),plan:s.method+'. Check the current inquiry status, contact history and consent before any outreach. Record the outcome or close without sending.'};
 });
 return {items,preview:items.map(x=>x.due+' '+x.name).join(' / ')};
}
