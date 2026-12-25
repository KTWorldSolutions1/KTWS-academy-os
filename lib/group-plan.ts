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
