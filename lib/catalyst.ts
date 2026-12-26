import type {RecordData as R} from './training.ts';
import {validCalendarDay} from './group-plan.ts';

export const channels=[
 'Market & labor demand','Community outreach','Funding & grants','Strategic partnerships',
 'Territories','Employers & carriers','Marketing campaigns','Enrollment & revenue','AI opportunities'
];
export const growthRoutes=['market','community','funding','partnerships','territory','carriers','marketing','forecast','ai'];
export const origins=['Internal record','External source','Estimate','AI recommendation'];
export const normalizeName=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
export function catalystIssue(r:R,old:R|undefined,rows:R[],manager:boolean){
 if(r.section!=='catalyst')return null;
 if(!channels.includes(r.workType)||!origins.includes(r.origin)||!validCalendarDay(r.due)||typeof r.details!=='string'||!r.details.trim()||typeof r.action!=='string'||!r.action.trim()||r.action.length>800)return 'Choose a channel, provenance, follow-up date, evidence and next action.';
 if(typeof r.territory!=='string'||!r.territory.trim()||r.territory.length>120)return 'Enter the geographic area served.';
 if(r.sourceUrl&&typeof r.sourceUrl!=='string')return 'Use a public HTTPS link.';
 if(r.origin==='External source'&&(!r.sourceUrl||!validCalendarDay(r.sourceDate)||r.publishedDate&&(!validCalendarDay(r.publishedDate)||r.publishedDate>r.sourceDate)))return 'External findings need an HTTPS source, discovery date and valid publication date if known.';
 if(r.origin==='Internal record'&&!r.linkedId)return 'Link the supporting campus record.';
 if(r.workType==='AI opportunities'&&r.origin!=='AI recommendation')return 'AI recommendations retain their original label.';
 if(r.workType==='Enrollment & revenue'&&(r.origin!=='Estimate'||!Number.isSafeInteger(r.seats)||r.seats<1||r.seats>100000||!Number.isFinite(r.amount)||r.amount<0||r.amount>1000000||!Number.isInteger(r.probability)||r.probability<0||r.probability>100))return 'Enter a whole prospect count, net tuition and a conversion assumption from 0 to 100.';
 if(old&&old.origin!==r.origin)return 'Provenance cannot be changed.';
 if(old?.status==='Complete'||old?.status==='Cancelled')return 'Review decisions are final. Create a separate follow-up.';
 if(['Complete','Cancelled'].includes(r.status)&&(!manager||!old||old.status!=='In review'))return 'Management must decide a previously submitted review.';
 if(rows.some(x=>x.kind==='enterprise-work'&&x.section==='catalyst'&&x.campusId===r.campusId&&x.id!==r.id&&x.workType===r.workType&&x.status!=='Cancelled'&&normalizeName(x.name)===normalizeName(r.name)&&normalizeName(x.territory||'')===normalizeName(r.territory)))return 'Open the matching opportunity in this territory.';
 return null;
}
export function projection(r:R){
 const expected=r.seats*r.probability/100;
 return {expected,revenue:Math.round(expected*r.amount*100)/100};
}
export function growthSummary(rows:R[],campus:string,day:string){
 const scoped=rows.filter(r=>r.campusId===campus);
 const opportunities=scoped.filter(r=>r.kind==='enterprise-work'&&r.section==='catalyst'&&r.status!=='Cancelled');
 const leads=scoped.filter(r=>r.kind==='leads');
 const converted=new Set(scoped.filter(s=>s.kind==='students'&&s.sourceLead&&s.status!=='Enrollment pending'&&leads.some(l=>l.id===s.sourceLead&&l.studentId===s.id)).map(s=>s.sourceLead));
 const open=opportunities.filter(r=>r.status!=='Complete');
 return {leads:leads.length,converted:converted.size,open:open.length,due:open.filter(x=>x.due<=day).length,reviewed:opportunities.length-open.length};
}
export function attributionIssue(r:R,old:R|undefined,rows:R[],role:string){
 if(!r.opportunityId&&!old?.opportunityId)return null;
 if(old&&old.opportunityId===r.opportunityId&&old.campusId===r.campusId&&old.kind===r.kind)return null;
 if(!['partners','leads','tasks'].includes(r.kind)||old&&r.opportunityId!==old.opportunityId)return 'Opportunity attribution cannot be changed.';
 const source=rows.find(x=>x.id===r.opportunityId&&x.kind==='enterprise-work'&&x.section==='catalyst'&&x.campusId===r.campusId);
 if(!source||source.status==='Cancelled'||!['Owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant'].includes(role))return 'Choose an authorized opportunity from this campus.';
 if(old)return null;
 if(r.kind!=='tasks'&&source.status!=='Complete')return 'Management review must precede referrals and partnerships.';
 if(r.kind==='leads'&&(!r.contactConsent||r.contactConsent!==true||!/^\S+@\S+\.\S+$/.test(r.email||'')||r.status!=='New inquiry'))return 'Confirm permission to record this referral and supply an email.';
 if(rows.some(x=>x.id!==r.id&&x.campusId===r.campusId&&(
  x.kind===r.kind&&x.opportunityId===r.opportunityId&&r.kind!=='leads'||
  r.kind==='partners'&&x.kind==='partners'&&normalizeName(x.name)===normalizeName(r.name)||
  r.kind==='leads'&&['students','leads'].includes(x.kind)&&(normalizeName(x.name)===normalizeName(r.name)||String(x.email||'').toLowerCase()===r.email.toLowerCase())
 )))return 'A matching record already exists. Open it in the original department.';
 return null;
}

export function visibleOpportunities(rows:R[],campus:string,selected:string[]){
 const ids=new Set(selected);
 return rows.filter(r=>r.kind==='enterprise-work'&&r.section==='catalyst'&&r.campusId===campus&&ids.has(r.id));
}
export function opportunityDates(r:R,rows:R[]){
 const events=[{date:r.createdAt,label:'Recorded'},...(r.origin==='External source'?[{date:r.sourceDate,label:'Discovered'},{date:r.publishedDate,label:'Published'}]:[]),
 ...rows.filter(x=>x.campusId===r.campusId&&x.opportunityId===r.id&&['tasks','partners','leads'].includes(x.kind)).map(x=>({date:x.createdAt,label:'Linked · '+x.name}))];
 return events.filter(x=>x.date).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
}
