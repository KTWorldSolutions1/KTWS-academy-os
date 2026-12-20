import type {RecordData as R} from './training.ts';
export const notificationCategories={
 briefing:'Daily intelligence briefing',compliance:'Urgent compliance alerts',leads:'New enrollment leads',documents:'Missing student documentation',attendance:'Student attendance exceptions',training:'Upcoming training appointments',testing:'Upcoming CDL testing',readiness:'Student testing readiness',assignments:'New employee assignments',overdue:'Overdue employee assignments',clockin:'Missed employee clock-ins',messages:'Internal messages',defects:'Equipment defects',outOfService:'Trucks placed out of service',maintenance:'Maintenance reminders',funding:'Funding authorization updates',tuition:'Tuition and invoice exceptions',complaints:'Student complaints',approvals:'Management approvals'
} as const;
export const connectedCategories=['briefing','leads','assignments','overdue','outOfService'] as const;
export const defaultPreferences={enabled:true,categories:[...connectedCategories] as string[],timeZone:'America/New_York',quietStart:'20:00',quietEnd:'07:00',urgentBypass:false};
export function preferenceProblem(p:any){
 if(!p||typeof p.enabled!=='boolean'||typeof p.urgentBypass!=='boolean'||!Array.isArray(p.categories)||p.categories.length>Object.keys(notificationCategories).length||p.categories.some((k:any)=>typeof k!=='string'||!Object.hasOwn(notificationCategories,k))||new Set(p.categories).size!==p.categories.length)return 'Choose valid notification categories.';
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.quietStart)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.quietEnd))return 'Quiet hours must be valid 24-hour times.';
 try{if(typeof p.timeZone!=='string'||p.timeZone.length>80)throw Error();new Intl.DateTimeFormat('en-US',{timeZone:p.timeZone}).format();}catch{return 'Choose a supported time zone.';}
 return null;
}
export function inQuietHours(p:typeof defaultPreferences,now:Date){
 const time=new Intl.DateTimeFormat('en-GB',{timeZone:p.timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
 return p.quietStart===p.quietEnd?false:p.quietStart<p.quietEnd?time>=p.quietStart&&time<p.quietEnd:time>=p.quietStart||time<p.quietEnd;
}
export type NotificationCandidate={key:string;category:string;campusId:string;recordId:string;recordKind:string;title:string;page:string};
/** Takes only records already filtered by server-side role and campus authorization. */
export function notificationCandidates(records:R[],role:string,staffId:string|undefined,day:string){
 const manager=['Owner','Regional admin','Campus manager'].includes(role),events:NotificationCandidate[]=[];
 const add=(r:R,category:string,title:string,page:string,key=category+':'+r.id)=>events.push({key,category,title,page,campusId:r.campusId,recordId:r.id,recordKind:r.kind});
 for(const r of records){
  if(!r.campusId)continue;
  if(r.kind==='campus-briefings'&&manager)add(r,'briefing','Your daily campus briefing is available','intelligence');
  if(r.kind==='tasks'&&r.assignedTo&&(manager||r.assignedTo===staffId)&&!['Complete','Cancelled'].includes(r.status)){
   add(r,'assignments','A campus assignment is ready for review','tasks','assignments:'+r.id+':'+r.assignedTo);
   if(r.due&&r.due<day)add(r,'overdue','A campus assignment is overdue','tasks','overdue:'+r.id+':'+r.assignedTo+':'+r.due);
  }
  if(r.kind==='fleet'&&r.status==='Out of service')add(r,'outOfService','A training vehicle is out of service',role==='Instructor'?'dispatch':'fleet');
  if(r.kind==='leads'&&r.status==='New inquiry'&&(manager||['Enrollment specialist','Admin assistant','Front desk'].includes(role)))add(r,'leads','A new enrollment lead needs review','leads');
 }
 return events.slice(0,100);
}
