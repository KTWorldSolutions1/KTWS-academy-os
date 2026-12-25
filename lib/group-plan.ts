import type {RecordData as R} from './training.ts';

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

// Publish only the student's own windows. Never expose roster IDs, staff
// assignments or another student's confirmation status to the portal.
export function studentGroupWindows(student:R,records:R[],from:string){
 type Window={date:string;start:string;end:string;label:string};
 const windows:Window[]=[];
 if(!student.id||!student.campusId||student.status==='Withdrawn')return windows;
 for(const day of records){
  if(day.kind!=='rotation-days'||day.status!=='Published'||day.campusId!==student.campusId||
    !/^\d{4}-\d\d-\d\d$/.test(day.date)||day.date<from)continue;
  if(records.some(x=>x.kind==='closures'&&x.campusId===day.campusId&&x.status==='Confirmed'&&
   x.startDate<=day.date&&day.date<=x.endDate))continue;
  const date=day.date;
  if(Array.isArray(day.fullDay)&&day.fullDay.includes(student.id)){
   for(const [start,end] of [['07:00','11:00'],['12:00','16:00']])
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
