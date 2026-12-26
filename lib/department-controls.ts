import type {RecordData as R} from './training.ts';
export const observations:Record<string,string[]>={
 'Instructor evaluation':['staff'],'Classroom observation':['classes','training-assignments'],
 'Enrollment audit':['enrollments'],'Training effectiveness':['unit-evidence','training-assignments'],
 'Student survey review':['students']
};
export const triggers=['Approval request','Correspondence','Sponsor allocation','Student support request','Shift handoff','Quality review','Purchase order','Funding research','Regulatory research'];
export const conditions=['Due or overdue','Overdue','Awaiting review'];
export const final=(r:R)=>['Complete','Cancelled'].includes(r.status);
export function controlIssue(r:R,old:R|undefined,rows:R[]){
 if(r.workType==='Quality review'){
  const evidence=rows.find(x=>x.id===r.evidenceId&&Object.hasOwn(observations,r.category)&&observations[r.category].includes(x.kind));
  if(!evidence||!(evidence.kind==='staff'?evidence.campusIds?.includes(r.campusId):evidence.campusId===r.campusId))return 'Choose evidence in this campus.';
  if(!Number.isInteger(r.score)||r.score<1||r.score>5||typeof r.details!=='string'||!r.details.trim())return 'Document the assessment and a score from 1 to 5.';
  if(old&&(old.evidenceId!==r.evidenceId||r.category!==old.category))return 'The evidence and review category are fixed.';
  if(old&&final(old))return 'Closed reviews cannot be rewritten.';
  if(r.score<=3&&(!r.assignedTo||!r.due||typeof r.remediation!=='string'||!r.remediation.trim()||r.remediation.length>1500))return 'Assign corrective work and a deadline for scores of 3 or below.';
  if(final(r)&&(typeof r.outcome!=='string'||!r.outcome.trim()))return 'Document the review outcome before closing.';
 }
 if(r.workType==='Workflow rule'){
  if(!triggers.includes(r.trigger)||!conditions.includes(r.condition)||!['Normal','High'].includes(r.priority)||!r.due)return 'Choose a trigger, condition, start date and priority.';
  if(!rows.some(x=>x.kind==='staff'&&x.id===r.assignedTo&&x.status==='Active'&&x.campusIds?.includes(r.campusId)&&['Campus manager','Regional admin'].includes(x.accessRole)))return 'Assign an active management reviewer at this campus.';
  if(!['Open','In review','Cancelled'].includes(r.status))return 'Use Open for a draft, In review to run, or Cancelled to disable.';
 }
 return null;
}
export function qualitySummary(rows:R[],campus:string){
 const reviews=rows.filter(r=>r.kind==='enterprise-work'&&r.campusId===campus&&r.section==='automation'&&r.workType==='Quality review'&&r.status!=='Cancelled'&&r.evidenceId&&Number.isInteger(r.score));
 const closed=reviews.filter(r=>r.status==='Complete');
 return {count:closed.length,mean:closed.length?closed.reduce((a,b)=>a+b.score,0)/closed.length:null,corrective:reviews.filter(r=>r.score<=3&&!final(r)).length};
}
export function matchesRule(rule:R,r:R,day:string){
 if(rule.kind!=='enterprise-work'||rule.workType!=='Workflow rule'||rule.section!=='automation'||rule.status!=='In review'||!rule.due||rule.due>day||!triggers.includes(rule.trigger))return false;
 if(r.kind!=='enterprise-work'||r.campusId!==rule.campusId||r.workType!==rule.trigger||final(r))return false;
 if(rule.condition==='Awaiting review')return r.status==='In review';
 return !!r.due&&(rule.condition==='Due or overdue'?r.due<=day:rule.condition==='Overdue'&&r.due<day);
}

// Preview only sources already available to this viewer. Scheduler deduplication
// remains authoritative and the preview never issues a task or approval.
export function rulePreview(rule:R,records:R[],campus:string,day:string){
 if(!campus||rule.campusId!==campus||rule.workType!=='Workflow rule'||rule.section!=='automation'||rule.kind!=='enterprise-work')return null;
 const issue=controlIssue(rule,undefined,records);
 if(issue)return {issue,matches:[]};
 const enabled={...rule,status:'In review'};
 return {issue:'',matches:records.filter(r=>matchesRule(enabled,r,day))};
}
