import type {RecordData as R} from './training.ts';
import {unavailableForLesson} from './staff-availability.ts';
const minute=(t:string)=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t||'')?Number(t.slice(0,2))*60+Number(t.slice(3)):NaN;
const clock=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export function assignmentSlotIssue(records:R[],campusId:string,employeeId:string,date:string,start:string,end:string,excludeId=''){
 const employee=records.find(r=>r.kind==='staff'&&r.id===employeeId&&r.status==='Active'&&r.campusIds?.includes(campusId));
 if(!employee)return 'Choose an active employee assigned to this campus.';
 const a=minute(start),b=minute(end);if(!Number.isFinite(a)||!Number.isFinite(b)||b-a<15||b-a>120)return 'Choose a work block of 15–120 minutes.';
 const shifts=records.filter(r=>r.kind==='shifts'&&r.employeeId===employeeId&&r.campusId===campusId&&r.date===date&&r.status==='Approved');
 if(!shifts.some(s=>minute(s.start)<=a&&minute(s.end)>=b))return 'An approved shift covering the entire work block is required.';
 if(unavailableForLesson(records,employeeId,date,start,end))return 'The employee has recorded unavailable time.';
 if(records.some(r=>r.id!==excludeId&&['tasks','appointments','schedules','training-assignments'].includes(r.kind)&&!['Complete','Completed','Cancelled'].includes(r.status)&&(r.assignedTo===employeeId||r.employeeId===employeeId)&&(r.date||r.due)===date&&minute(r.start)<b&&minute(r.end)>a))return 'The employee already has scheduled work in this block.';
 return null;
}
export function suggestedAssignmentSlots(records:R[],campusId:string,date:string,priority:string){
 const slots:any[]=[];for(const shift of records.filter(r=>r.kind==='shifts'&&r.status==='Approved'&&r.campusId===campusId&&r.date===date)){
 const staff=records.find(r=>r.id===shift.employeeId&&r.kind==='staff');if(!staff)continue;
 for(let t=minute(shift.start);t+30<=minute(shift.end);t+=30){const start=clock(t),end=clock(t+30);if(!assignmentSlotIssue(records,campusId,staff.id,date,start,end)){slots.push({employeeId:staff.id,name:staff.name,role:staff.accessRole,start,end,shiftId:shift.id,breakMinutes:Number(shift.breakMinutes||0),roleMatch:/student|training/i.test(priority)?/Instructor|Campus manager/.test(staff.accessRole):/Campus manager|Admin assistant/.test(staff.accessRole)});break;}}
 }return slots.sort((a,b)=>Number(b.roleMatch)-Number(a.roleMatch)||a.name.localeCompare(b.name));
}
