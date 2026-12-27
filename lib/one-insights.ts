import {enterpriseManagers,permittedWork,enterpriseSectionAllowed} from './academy-enterprise.ts';
import {moduleAllowed} from './roles.ts';
import {staffCredentialStatus} from './staff-credentials.ts';
import {unresolvedVehicleDefects} from './training-dispatch.ts';
import {validCalendarDay} from './group-plan.ts';
import type {RecordData as R} from './training.ts';

export function recommendations(rows:R[],role:string,campus:string,employee:string,day:string,explain?:(label:string,items:R[],target:string)=>void){
 if(!campus||!validCalendarDay(day))return [];
 const local=rows.filter(x=>x.campusId===campus);
 const alerts:{id:string;label:string;count:number;href:string}[]=[];
 function add(id:string,label:string,items:R[],target:string){
  if(items.length)explain?.(label,items,target);
  if(items.length)alerts.push({id,label,count:items.length,href:'/?campus='+encodeURIComponent(campus)+'&'+target});
 }
 const due=(x:R)=>validCalendarDay(x.due)&&x.due<=day;
 const manager=enterpriseManagers.includes(role);
 if(moduleAllowed(role,'tasks'))add('tasks',manager?'Campus tasks due':'My tasks due',local.filter(x=>x.kind==='tasks'&&due(x)&&!['Complete','Completed','Cancelled'].includes(x.status)&&(manager||employee&&x.assignedTo===employee)),'view=tasks');
 if(enterpriseSectionAllowed(role,'enrollment')&&moduleAllowed(role,'leads')){
  add('inquiries','Inquiries needing follow-up',local.filter(x=>x.kind==='leads'&&validCalendarDay(x.followUp)&&x.followUp<=day&&!['Enrolled','Closed'].includes(x.status)),'surface=enterprise&section=enrollment');
  add('applications','Pending enrollment reviews',local.filter(x=>x.kind==='enrollments'&&x.workflowVersion==='360'&&x.status==='Application review'),'surface=enterprise&section=enrollment');
 }
 if(moduleAllowed(role,'funding-invoices')){
  add('invoice','Issued invoices past due date · verify remittance',local.filter(x=>x.kind==='funding-invoices'&&x.status==='Issued — manually confirmed'&&validCalendarDay(x.dueDate)&&x.dueDate<day),'view=funding-invoices');
  if(manager)add('disputes','Disputed or pending sponsor allocations',local.filter(x=>x.kind==='enterprise-work'&&x.workType==='Sponsor allocation'&&['In review','Open'].includes(x.status)),'view=funding-invoices');
 }
 for(const [section,title] of [['office','Front Office'],['registrar','Registrar'],['automation','Management']]){
  if(enterpriseSectionAllowed(role,section))add(section,title+' items due',local.filter(x=>x.kind==='enterprise-work'&&x.section===section&&permittedWork(role,x,employee)&&due(x)&&!['Complete','Cancelled'].includes(x.status)&&(manager||employee&&x.assignedTo===employee)),'surface=enterprise&section='+section);
 }
 if(moduleAllowed(role,'fleet'))add('fleet','Vehicles with unresolved defects',local.filter(x=>x.kind==='fleet'&&unresolvedVehicleDefects(local,x.id).length),'view=fleet');
 if(manager&&moduleAllowed(role,'credentials'))add('credentials','Expired or overdue credential checks',local.filter(x=>x.kind==='staff-credentials'&&['Expired','Review overdue'].includes(staffCredentialStatus(x,day))),'view=credentials');
 return alerts;
}
