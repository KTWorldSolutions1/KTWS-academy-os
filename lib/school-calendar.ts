import type {RecordData as R} from './training.ts';
export type CalendarEntry={id:string;date:string;label:string;category:string;campusId:string;status:string;private?:boolean;description?:string;endDate?:string;startTime?:string;endTime?:string};
export const ANNOUNCEMENT_LEVELS=['Information','Important','Urgent'] as const;
export const ANNOUNCEMENT_AUDIENCES=['Students','Staff','Everyone'] as const;
export const CLOSURE_REASONS=['Holiday','Weather','Maintenance','Emergency','Staff development','Other'] as const;
const validDay=(value:string)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
export function monthDay(value:unknown):string|null{
 if(typeof value!=='string')return null;
 const text=value.trim(), match=/^(?:\d{4}-)?(\d{2})-(\d{2})$/.exec(text);
 if(!match)return null;
 const m=Number(match[1]),d=Number(match[2]);
 if(m<1||m>12||d<1||d>31)return null;
 // February 29 is preserved for leap-year birthdays; it only appears in leap years.
 const year=Number(text.length===10?text.slice(0,4):2024);
 const check=new Date(Date.UTC(year,m-1,d));
 return check.getUTCMonth()===m-1&&check.getUTCDate()===d?match[1]+'-'+match[2]:null;
}
export function validateCalendarRecord(r:R):string|null{
 if(r.kind==='announcements'){
  if(!['Draft','Published','Archived'].includes(r.status)||!ANNOUNCEMENT_LEVELS.includes(r.priority)||!ANNOUNCEMENT_AUDIENCES.includes(r.audience))return 'Choose announcement status, priority and audience.';
  if(!r.campusId||r.campusId==='__legacy__')return 'Choose a campus for every announcement.';
  if(typeof r.body!=='string'||r.body.trim().length<8||r.body.length>2500)return 'Announcements need a message between 8 and 2,500 characters.';
  if(!validDay(r.startDate)||!validDay(r.endDate)||r.endDate<r.startDate)return 'Select a valid start and end date.';
  if(r.publishOnPortal!==true&&r.publishOnPortal!==false)return 'Choose whether students may see this announcement.';
 }
 if(r.kind==='closures'){
  if(!['Planned','Confirmed','Cancelled'].includes(r.status)||!CLOSURE_REASONS.includes(r.reason))return 'Choose a valid closure status and reason.';
  if(!r.campusId||r.campusId==='__legacy__')return 'Choose a campus for school closure.';
  if(!validDay(r.startDate)||!validDay(r.endDate)||r.endDate<r.startDate)return 'Choose a valid closure period.';
  if(typeof r.body!=='string'||r.body.trim().length<8||r.body.length>1500)return 'Closure notices require a short explanation.';
  if(r.publishOnPortal!==true&&r.publishOnPortal!==false)return 'Choose whether students may see the closure.';
 }
 if(r.kind==='staff'&&r.birthdayMonthDay!=null&&r.birthdayMonthDay!==''){
  if(!monthDay(r.birthdayMonthDay))return 'Use MM-DD format for a staff birthday; no birth year is required.';
  if(typeof r.birthdayCalendarOptIn!=='boolean')return 'Record staff consent before showing a birthday on the management calendar.';
 }
 return null;
}
export function withinNoticeRange(r:R,asOf:string){
 return r.startDate<=asOf&&asOf<=r.endDate;
}
export function studentFacingNotices(records:R[],campusId:string,asOf:string){
 return records.filter(r=>r.campusId===campusId&&r.publishOnPortal===true&&withinNoticeRange(r,asOf)&&
 ((r.kind==='announcements'&&r.status==='Published'&&['Students','Everyone'].includes(r.audience))||(r.kind==='closures'&&r.status==='Confirmed')))
 .sort((a,b)=>(a.kind==='closures'?-1:0)-(b.kind==='closures'?-1:0)||(['Urgent','Important','Information'].indexOf(a.priority||'Information')-['Urgent','Important','Information'].indexOf(b.priority||'Information'))||String(b.startDate).localeCompare(String(a.startDate)))
 .slice(0,20)
 .map(r=>({id:r.id,kind:r.kind,title:r.name,body:r.body,priority:r.kind==='closures'?'Urgent':r.priority,startDate:r.startDate,endDate:r.endDate,reason:r.kind==='closures'?r.reason:null}));
}
// Calendar is a read-only projection of the published rotation, not a second schedule.
export function rotationCalendarEntries(records:R[],year:number,month:number):CalendarEntry[]{
 const ym=String(year)+'-'+String(month).padStart(2,'0'),entries:CalendarEntry[]=[];
 const safeTime=(v:unknown)=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
 const latest=new Map<string,R>();
 for(const day of records){
  if(day.kind!=='rotation-days'||day.status!=='Published'||!day.campusId||!validDay(day.date)||day.date.slice(0,7)!==ym)continue;
  const key=day.campusId+':'+day.date,previous=latest.get(key);
  if(!previous||Number(day.revision||0)>Number(previous.revision||0))latest.set(key,day);
 }
 for(const day of latest.values()){
  if(records.some(c=>c.kind==='closures'&&c.status==='Confirmed'&&c.campusId===day.campusId&&c.startDate<=day.date&&day.date<=c.endDate))continue;
  const studentNames=(ids:unknown)=>Array.isArray(ids)?ids.flatMap(id=>{
   const row=records.find(s=>s.kind==='students'&&s.id===id&&s.campusId===day.campusId&&s.status!=='Withdrawn');
   return row?[row.name]:[];
  }):[];
  const staffName=(id:unknown)=>records.find(s=>s.kind==='staff'&&s.id===id&&s.status==='Active'&&s.campusIds?.includes(day.campusId))?.name;
  const [a,b,c]=(Array.isArray(day.coverage)?day.coverage:[]).map(staffName);
  const classroom=c?' · Incoming classroom: '+c:'';
  const add=(start:string,end:string,category:string,status:string,description:string)=>{
   const id='rotation-calendar:'+day.campusId+':'+day.date+':'+category+':'+start;
   if(!entries.some(e=>e.id===id))entries.push({id,date:day.date,campusId:day.campusId,startTime:start,endTime:end,
    label:start+'–'+end+' '+category,category,status,description});
  };
  const full=studentNames(day.fullDay);
  if(full.length)for(const [start,end] of [['07:00','11:00'],['12:00','16:00']])add(start,end,'Full-day training','Scheduled',
    'Regular group: '+full.join(', ')+' · Lunch 11:00–12:00'+classroom+' · Refer to supplemental blocks for proposed instructor coverage.');
  for(const [i,slot] of (Array.isArray(day.blocks)?day.blocks:[]).entries()){
   if(!slot||!safeTime(slot.start)||!safeTime(slot.end)||slot.start>=slot.end||!Array.isArray(slot.studentIds))continue;
   const names=studentNames(slot.studentIds);
   const status=slot.conditional?'Conditional — outstanding exam or remediation only; otherwise reserve':slot.confirmationPending?'Confirm attendance':'Scheduled';
   const coverage=a&&b?' · Proposed coverage: Returning group '+(i%2?a:b)+'; regular group '+(i%2?b:a):' · Check instructor coverage on Rotation board';
   add(slot.start,slot.end,'Supplemental training',status,(names.length?'Returning students: '+names.join(', '):'Reserve / check roster')+coverage+classroom+' · Planned group instruction; not attendance or driving credit.');
  }
 }
 return entries.sort((a,b)=>a.date.localeCompare(b.date)||(a.startTime||'').localeCompare(b.startTime||'')||a.category.localeCompare(b.category));
}
export function calendarEntries(records:R[],year:number,month:number):CalendarEntry[]{
 const ym=String(year)+'-'+String(month).padStart(2,'0'),result:CalendarEntry[]=[];
 const dateInMonth=(v:string)=>v?.slice(0,7)===ym;
 const add=(r:R,date:string,label:string,category:string,privateValue=false,endDate?:string)=>{
  if(dateInMonth(date))result.push({id:r.id+':'+category,date,label,category,campusId:r.campusId||'',status:r.status,description:r.body||r.description,endDate,private:privateValue});
 };
 for(const r of records){
  if(r.kind==='closures'&&r.status!=='Cancelled'){
   for(let dt=r.startDate;validDay(dt)&&dt<=r.endDate&&dt.slice(0,7)<=ym;){
    add(r,dt,r.name,'Closure');
    const next=new Date(dt+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);dt=next.toISOString().slice(0,10);
   }
  }else if(r.kind==='announcements'&&r.status==='Published')add(r,r.startDate,r.name,'Announcement');
  else if(r.kind==='classes'){add(r,r.startDate,r.name+' starts','Class start');add(r,r.endDate,r.name+' ends','Class end');}
  else if(r.kind==='appointments'||r.kind==='schedules')add(r,r.date,r.name,'Appointment');
  else if(r.kind==='tasks'&&!['Complete','Cancelled'].includes(r.status))add(r,r.due,r.name,'Task');
  else if(r.kind==='students'&&r.dob){
   const md=monthDay(r.dob);
   if(md&&Number(md.slice(0,2))===month)add(r,ym+'-'+md.slice(3),r.name+' — birthday','Student birthday',true);
  }else if(r.kind==='staff'&&r.birthdayCalendarOptIn===true){
   const md=monthDay(r.birthdayMonthDay);
   if(md&&Number(md.slice(0,2))===month)add(r,ym+'-'+md.slice(3),r.name+' — birthday','Staff birthday',true);
  }
 }
 return [...result,...rotationCalendarEntries(records,year,month)].sort((a,b)=>a.date.localeCompare(b.date)||(a.startTime||'').localeCompare(b.startTime||'')||a.category.localeCompare(b.category));
}

