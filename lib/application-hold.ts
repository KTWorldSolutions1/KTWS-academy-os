import type {RecordData as R} from './training.ts';
import {enterpriseManagers} from './academy-enterprise.ts';
import {validCalendarDay} from './group-plan.ts';
import {deskDay} from './desk-checks.ts';

export function holdDecision(row:R,old:R|undefined,rows:R[],role:string,actor:string,now:string){
 const history:R[]=old?.holdHistory||[],latest=history.at(-1),held=latest?.action==='Defer';
 const request=row.holdRequest;
 if(!request){
  if(held&&(row.status!=='Waitlist'||row.classId||row.approvalRequested))return {issue:'Management must resume this application before class selection or approval.'};
  return {history};
 }
 if(!old||!enterpriseManagers.includes(role)||old.status==='Enrolled'||row.status==='Enrolled'||row.approvalRequested)return {issue:'Only management can change a pending application hold.'};
 const campus=rows.find(x=>x.kind==='campuses'&&x.id===row.campusId);
 const today=campus&&deskDay(campus,now);
 const {action,reason,reviewOn}=request;
 if(!today||typeof reason!=='string'||!reason.trim()||reason.length>500)return {issue:'Give a reason of up to 500 characters at a supported campus.'};
 if(held){
  if(action!=='Resume'||row.status!=='Application review'||row.classId)return {issue:'Resume the application before selecting a new cohort.'};
 }else if(action!=='Defer'||row.status!=='Waitlist'||row.classId||!validCalendarDay(reviewOn)||reviewOn<=today)return {issue:'Choose a future review date and release the proposed cohort.'};
 return {history:[...history,{action,reason:reason.trim(),at:now,actor,reviewOn:held?'':reviewOn,previousClassId:old.classId||''}]};
}

export function pendingDeferrals(rows:R[],campusId:string,role:string){
 if(!campusId||!enterpriseManagers.includes(role))return [];
 return rows.filter(r=>r.kind==='enrollments'&&r.workflowVersion==='360'&&r.campusId===campusId&&r.status==='Waitlist')
 .flatMap(application=>{
  const hold=Array.isArray(application.holdHistory)?application.holdHistory.at(-1):null;
  return hold?.action==='Defer'&&validCalendarDay(hold.reviewOn)?[{id:application.id,name:application.name,day:String(hold.reviewOn),step:application.step}]:[];
 }).sort((a,b)=>a.day.localeCompare(b.day)||String(a.name).localeCompare(String(b.name)));
}
