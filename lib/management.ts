import {activeSessions,duration,type RecordData as R} from './training.ts';
export const authority=(r:string)=>['Campus manager','Owner'].includes(r);
export const choices:Record<string,string[]>={
 students:['School graduation','CDL issuance','Cohort','Training phase','Documentation deadline','Attendance correction','Training hours correction','Workflow exception'],
 enrollments:['Application hold','Documentation deadline','Workflow exception'],
 tasks:['Task disposition','Deadline','Workflow exception'],
 'training-assignments':['Reschedule','Scheduling exception'],
 appointments:['Reschedule','Scheduling exception'],
 'enterprise-work':['Deadline','Approval decision','Workflow exception']
};
export const values:Record<string,string[]>={
 'School graduation':['Graduated','Reopened for correction'],
 'CDL issuance':['Issued','Reopened for correction'],
 'Training phase':['Enrolled','Classroom','Waiting for permit','Yard','Road','Test preparation','Training complete','Suspended','On hold'],
 'Attendance correction':['Void incorrect entry'],'Training hours correction':['Correct time interval'],
 'Application hold':['Defer','Resume'],'Approval decision':['In review','Complete','Cancelled'],
 'Task disposition':['Open','Complete'],
};
export const dates=['Documentation deadline','Deadline','Reschedule'];
export function decisionId(id:string,field:string){return 'decision:'+id+':'+field}
export function decisionFor(rows:R[],s:R,field:string){
 return rows.find(x=>x.kind==='management-decisions'&&x.target===s.id&&x.campusId===s.campusId&&x.field===field);
}
export function fieldValue(s:R,field:string){
 if(field==='Cohort')return s.classId;
 if(field==='Reschedule')return s.date;
 if(field==='Deadline')return s.due;
 return s.status;
}
export function decide(input:R,rows:R[],access:any,now:string){
 const s=rows.find(x=>x.id===input.target),field=String(input.field);
 if(!authority(access.role)||!s?.campusId||s.campusId!==input.campusId||
 (access.role!=='Owner'&&!access.campusIds.includes(s.campusId))||
 !rows.some(c=>c.kind==='campuses'&&c.id===s.campusId&&c.status==='Active')||
 !Object.hasOwn(choices,s.kind)||!choices[s.kind].includes(field))throw Error('Choose a permitted record in your campus.');
 const old=decisionFor(rows,s,field);
 if(input.id!==decisionId(s.id,field)||input.id.length>100||input.targetRevision!==s.revision||!s.revision||
 (old?.revision||0)!==(input.revision||0)||rows.some(x=>x.id===input.id&&x!==old))throw Error('Record changed. Reopen it before confirming.');
 const value=(key:string)=>typeof input[key]==='string'?input[key].trim():'';
 const reason=value('reason'),notes=value('notes'),followUp=value('followUp'),next=value('next'),reference=value('reference');
 if(input.confirmed!==true||reason.length<5||notes.length<5||!next||next.length>180||
 Math.max(reason.length,notes.length,reference.length,followUp.length)>1000)throw Error('Enter the change, reason and management notes and confirm.');
 if(values[field]&&!values[field].includes(next))throw Error('Invalid selection.');
 if(dates.includes(field)&&(!/^\d{4}-\d\d-\d\d$/.test(next)||!Number.isFinite(Date.parse(next))||new Date(next).toISOString().slice(0,10)!==next))throw Error('Choose a valid date.');
 if(['Graduated','Issued'].includes(next)&&reference.length<5&&(field==='CDL issuance'||followUp.length<5))throw Error('Reference the evidence or defer school paperwork with a follow-up.');
 if(old?.followUp&&!followUp&&reference.length<5)throw Error('Reference the resolution of the deferred item.');
 if(followUp&&followUp.length<5)throw Error('Describe the outstanding work.');
 let change:R|undefined;
 let interval='';
 if(field==='Application hold'){
  if(s.workflowVersion!=='360'||s.status==='Enrolled')throw Error('Choose a pending Enrollment 360 application.');
  change={...s,status:next==='Defer'?'Waitlist':'Application review',classId:'',approvalRequested:false,holdRequest:{action:next,reason,reviewOn:value('reviewOn')}};
 }
 if(field==='Approval decision'){
  if(s.workType!=='Approval request')throw Error('Choose an approval request.');
  change={...s,status:next,outcome:notes};
 }
 if(field==='Attendance correction'||field==='Training hours correction'){
  const original=activeSessions(s).find((x:any)=>x.id===value('segment'));
  if(!original||!original.id||reference.length<5)throw Error('Select a current segment and reference its source.');
  const id=crypto.randomUUID(),correctionOf=original.id,correctionReason=reason+' — '+reference;
  const base={id,correctionOf,correctionReason,date:original.date,phase:original.phase,instructor:original.instructor};
  let entry:any={...base,attendance:'Voided',hours:0};
  interval=original.date+' '+original.phase+' '+original.hours+' h';
  if(field==='Training hours correction'){
   const start=value('start'),end=value('end'),breakMinutes=Number(value('breakMinutes'));
   if(!original.start||!original.end||!['Present','Late','Left early'].includes(original.attendance)||!Number.isInteger(breakMinutes)||breakMinutes<0||!start||!end||start>=end)throw Error('Choose an attended timed entry and provide actual times.');
   const hours=duration(start,end,breakMinutes);
   if(!hours||hours>12)throw Error('Check the supported elapsed time.');
   const {watchId,watchRevision,...source}=original;
   entry={...source,...base,start,end,breakMinutes,hours};
  }
  change={...s,sessions:[...(s.sessions||[]),entry]};
 }
 if(field==='Cohort'){
  const cls=rows.find(c=>c.kind==='classes'&&c.id===next&&c.campusId===s.campusId&&c.program===s.program);
  if(!cls||!cls.startDate||['Cancelled','Archived'].includes(cls.status)||s.status==='Withdrawn'||s.status==='Graduated'||s.enrollmentId)throw Error('Use the linked enrollment or an eligible class in the same campus and program.');
  change={...s,classId:cls.id,cohort:cls.name};
 }
 if(field==='Training phase'){
  if(next==='Training complete'&&reference.length<5)throw Error('Reference the school training determination. This change does not certify regulatory completion.');
  if(!values[field].includes(s.status))throw Error('Reconcile admission or withdrawal through the original workflow first.');
  change={...s,status:next};
 }
 if(field==='Task disposition')change={...s,status:next};
 if(field==='Deadline')change={...s,due:next};
 if(field==='Reschedule')change={...s,date:next};
 const previous=interval||(change?fieldValue(s,field):old?.next||(['School graduation','CDL issuance'].includes(field)?'No administrative decision':s.status));
 const effectiveDate=field==='School graduation'&&next==='Graduated'?(value('effectiveDate')||old?.effectiveDate):undefined;
 if(effectiveDate&&(!/^\d{4}-\d\d-\d\d$/.test(effectiveDate)||!Number.isFinite(Date.parse(effectiveDate))||new Date(effectiveDate).toISOString().slice(0,10)!==effectiveDate||effectiveDate>now.slice(0,10)||effectiveDate<(s.startDate||'')||effectiveDate!==old?.effectiveDate&&reference.length<5))throw Error('Use a documented graduation date within the enrollment period and include its source.');
 const event={...(field==='School graduation'&&next==='Graduated'&&effectiveDate?{effectiveDate}:{}),previous:previous||'Unset',next:interval?next+' · '+change!.sessions.at(-1).hours+' h · '+value('segment'):next,reason,notes,reference,followUp,at:now,actor:access.employeeId||access.user.userId,role:access.role};
 const record:R={id:input.id,kind:'management-decisions',name:field,status:followUp?'Deferred':'Recorded',target:s.id,field,campusId:s.campusId,
 revision:old?.revision,...event,history:[...(old?.history||[]),event]};
 return {record,change};
}
