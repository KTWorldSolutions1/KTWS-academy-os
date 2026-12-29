import type {RecordData as R} from './training.ts';

export const validCalendarDay=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;

// All schedule surfaces use the latest published campus/day revision. Drafts are
// separate, and a confirmed closure suppresses the published instructional plan.
export function publishedRotationDays(records:R[]):R[]{
 const latest=new Map<string,R>();
 for(const day of records){
  if(day.kind!=='rotation-days'||day.status!=='Published'||!day.campusId||!validCalendarDay(day.date))continue;
  const key=day.campusId+':'+day.date,prior=latest.get(key);
  if(!prior||Number(day.revision||0)>Number(prior.revision||0))latest.set(key,day);
 }
 return [...latest.values()].filter(day=>!records.some(c=>c.kind==='closures'&&c.status==='Confirmed'&&c.campusId===day.campusId&&c.startDate<=day.date&&day.date<=c.endDate));
}

export function closureConflict(row:R,prior:R|undefined,records:R[]){
 const closed=(date:string)=>date&&records.some(c=>c.kind==='closures'&&c.status==='Confirmed'&&c.campusId===row.campusId&&c.startDate<=date&&date<=c.endDate);
 if(row.kind==='students')return (row.sessions||[]).some((s:any)=>closed(s.date)&&s.attendance!=='Voided'&&
  !prior?.sessions?.some((old:any)=>old.id===s.id&&JSON.stringify(old)===JSON.stringify(s)));
 return ['shifts','schedules','yard-turns','training-assignments','rotation-days'].includes(row.kind)&&
  !['Cancelled','Voided'].includes(row.status)&&!!closed(row.date||row.startDate);
}

export function blockCalendar(date:string,start:string,end:string,minutes:number,conditional=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||![start,end].every(t=>/^\d\d:\d\d$/.test(t))||![5,15,30,60].includes(minutes))throw Error('Check calendar time');
 const stamp=(time:string)=>date.replaceAll('-','')+'T'+time.replace(':','')+'00';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Academy OS//Training//EN','BEGIN:VEVENT',
  'UID:'+stamp(start)+'-training@academy.ktworldsolutions.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
  'DTSTART;TZID=America/New_York:'+stamp(start),'DTEND;TZID=America/New_York:'+stamp(end),
  'SUMMARY:Academy training'+(conditional?' - confirmation required':''),'STATUS:'+(conditional?'TENTATIVE':'CONFIRMED'),
  'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Academy training','TRIGGER:-PT'+minutes+'M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}

/** Greensboro's updated full-day schedule applies from its requested effective date. */
export function fullDayWindows(records:R[],campusId:string,date:string){
 const noon=date>='2026-12-29'&&records.some(c=>c.kind==='campuses'&&c.id===campusId&&/greensboro/i.test(c.name));
 return noon?[['07:00','12:00'],['13:00','16:00']]:[['07:00','11:00'],['12:00','16:00']];
}

// Publish only the student's own windows. Never expose roster IDs, staff
// assignments or another student's confirmation status to the portal.
export function studentGroupWindows(student:R,records:R[],from:string){
 type Window={date:string;start:string;end:string;label:string};
 const windows:Window[]=[];
 if(!student.id||!student.campusId||student.status==='Withdrawn')return windows;
 for(const day of publishedRotationDays(records)){
  if(day.campusId!==student.campusId||day.date<from)continue;
  const date=day.date;
  if(Array.isArray(day.fullDay)&&day.fullDay.includes(student.id)){
   for(const [start,end] of fullDayWindows(records,student.campusId,date))
    windows.push({date,start,end,label:'Full-day group'});
  }
  for(const slot of Array.isArray(day.blocks)?day.blocks:[]){
   const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
   if(!Array.isArray(slot?.studentIds)||!slot.studentIds.includes(student.id)||
    !time.test(slot.start)||!time.test(slot.end)||slot.start>=slot.end)continue;
   const label=slot.conditional?'Conditional · check with campus':slot.confirmationPending?'Confirmation pending':'Supplemental group';
   windows.push({date,start:slot.start,end:slot.end,label});
  }
 }
 return windows.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
}

