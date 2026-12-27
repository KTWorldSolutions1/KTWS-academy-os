import {availableSchoolSections} from './simple-navigation.ts';
import {enterpriseAdmissions,enterpriseManagers,enterpriseSections,enterpriseSectionAllowed} from './academy-enterprise.ts';
import type {RecordData as R} from './training.ts';

export type ActionId='academic'|'accountability'|'wheel'|'disputes'|'approval'|'performance'|'enroll'|'follow'|'request'|'due'|'flow'|'open'|'draft-rule'|'exceptions'|'visit'|'sequence';
type Definition={id:ActionId;label:string;mode:'ASK'|'GUIDE'|'EXECUTE'|'AUTOMATE';risk:'read'|'internal'|'review';roles:string[];inputs:string[];requires:string[];approval:string;handler:string};
const staff=[...enterpriseAdmissions,'Front desk','Instructor'];
export const definitions:Definition[]=[
 {id:'academic',label:'Review graduation and historical grades',mode:'GUIDE',risk:'read',roles:enterpriseManagers,inputs:['student name or number'],requires:['students','theory-history'],approval:'Source review and instructor attestation in student record',handler:'academicReview'},
 {id:'enroll',label:'Start or resume Enrollment 360',mode:'EXECUTE',risk:'review',roles:enterpriseAdmissions,inputs:['lead or student'],requires:['students','leads','enrollments'],approval:'Confirm draft only. Enrollment requires independent readiness checks.',handler:'enrollmentDraft'},
 {id:'visit',label:'Schedule an admissions visit',mode:'EXECUTE',risk:'review',roles:enterpriseAdmissions,inputs:['lead','employee','deadline','start','end','room'],requires:['appointments','leads'],approval:'Review times. No external invitation.',handler:'bookVisit'},
 {id:'sequence',label:'Plan a recruitment sequence',mode:'EXECUTE',risk:'review',roles:enterpriseAdmissions,inputs:['lead','employee','deadline','steps'],requires:['tasks','leads'],approval:'Confirm internal reviews. Communications require separate consent and authorization.',handler:'reviewSequence'},
 {id:'follow',label:'Assign an inquiry follow-up',mode:'EXECUTE',risk:'internal',roles:enterpriseAdmissions,inputs:['lead','employee','deadline'],requires:['tasks','leads'],approval:'Internal assignment only',handler:'reviewTask'},
 {id:'approval',label:'Route a student approval request',mode:'EXECUTE',risk:'review',roles:enterpriseAdmissions,inputs:['student','category','reason','employee','deadline'],requires:['students','enterprise-work'],approval:'Separate management decision in Registrar',handler:'routeReview'},
 {id:'request',label:'Prepare a student document request',mode:'EXECUTE',risk:'review',roles:enterpriseAdmissions,inputs:['student','document category','employee','deadline'],requires:['students','enterprise-work'],approval:'Internal only. Management verifies the file.',handler:'officeRequest'},
 {id:'due',label:'Show work due at this campus',mode:'ASK',risk:'read',roles:staff,inputs:[],requires:['tasks'],approval:'Read only',handler:'dueWork'},
 {id:'draft-rule',label:'Draft a review automation',mode:'AUTOMATE',risk:'review',roles:enterpriseManagers,inputs:['trigger','condition','employee','deadline','priority'],requires:['enterprise-work'],approval:'Manager must enable separately in Flow',handler:'draftRule'},
 ...(['accountability','wheel','disputes'] as const).map(id=>({id,label:id==='wheel'?'Verified driving this week':id==='disputes'?'Disputed records':'Missing instructor verifications',mode:'ASK' as const,risk:'read' as const,roles:id==='disputes'?enterpriseManagers:[...enterpriseManagers,'Instructor'],inputs:id==='wheel'?['student name']:[],requires:['students'],approval:'Read only within assigned evidence',handler:'trainingReport'})),
 {id:'performance',label:'Show campus performance',mode:'ASK',risk:'read',roles:enterpriseManagers,inputs:[],requires:['tasks','students','leads','enterprise-work','funding-invoices'],approval:'Management only',handler:'campusReport'},
 {id:'exceptions',label:'Review operational exceptions',mode:'ASK',risk:'read',roles:staff,inputs:[],requires:[],approval:'Read only',handler:'recommendations'},
 {id:'flow',label:'Configure Academy Flow',mode:'AUTOMATE',risk:'review',roles:enterpriseManagers,inputs:[],requires:['enterprise-work'],approval:'Manager previews and enables in Flow',handler:'openFlow'},
 {id:'open',label:'Open a workspace',mode:'GUIDE',risk:'read',roles:staff,inputs:['workspace'],requires:[],approval:'Destination checks apply',handler:'navigate'}
];
export const registry=definitions.map(d=>({...d,scope:'current active campus',output:['status','summary','link','choices'],recovery:'Revalidate and resume using the same operation ID',audit:'Private command history and native mutation audit'}));
export function destinations(role:string){
 const pages=availableSchoolSections(role).flatMap(s=>s.pages.map(x=>({id:'view:'+x.id,label:x.label})));
 return [...pages,...enterpriseSections.filter(x=>x.id!=='recruiting'&&enterpriseSectionAllowed(role,x.id)).map(x=>({id:'section:'+x.id,label:x.name}))];
}
export function intent(text:string):{id:ActionId;query:string}|null{
 const t=text.trim().replace(/[?.!]$/,'');
 const rules:[ActionId,RegExp][]=[
 ['academic',/^(?:management override|open management override|correct graduation|reopen graduation|review graduation|show graduation blockers|review historical grades|review historical theory) for (.+)$/i],
 ['academic',/^(?:how do i |how to )?(?:review graduation|record historical theory|review historical grades|reconcile historical theory)$/i],
 ['enroll',/^(?:create (?:an? )?enrollment for|start (?:an? )?application for|enroll|resume enrollment for)\s+(.+)$/i],
 ['visit',/^(?:schedule|book) (?:an? )?(?:admissions )?(?:visit|appointment|tour) for\s+(.+)$/i],
 ['sequence',/^(?:plan|create|schedule) (?:a )?(?:recruitment|follow-up) sequence for\s+(.+)$/i],
 ['follow',/^(?:follow up with|assign (?:a )?follow-up for)\s+(.+)$/i],
 ['approval',/^(?:request approval for|route a student approval request for)\s+(.+)$/i],
 ['request',/^(?:request documents? (?:from|for)|create (?:a )?document request for)\s+(.+)$/i],
 ['due',/^(?:show |list )?(?:my |campus )?(?:tasks|work|follow-ups) due(?: today)?$/i],
 ['draft-rule',/^(?:draft (?:a )?(?:review )?automation|create (?:a )?(?:workflow|flow) rule)$/i],
 ['wheel',/^(?:show (?:me )?)?(.+?)[’']s (?:actual |verified )?driving time this week$/i],
 ['disputes',/^(?:show |list )(?:all )?students with disputed training records$/i],
 ['accountability',/^(?:identify |show |list )?missing instructor verifications$/i],
 ['performance',/^(?:show |review )?campus performance$/i],
 ['exceptions',/^(?:show (?:operational )?exceptions|what needs attention|review exceptions)$/i],
 ['flow',/^(?:open academy flow|create (?:an? )?automation|automate)$/i],
 ['open',/^(?:open|guide me to|go to)\s+(.+)$/i]];
 for(const [id,re] of rules){const m=t.match(re);if(m)return {id,query:(m[1]||'').trim()}}
 return null;
}
export function candidates(rows:R[],campus:string,id:ActionId,query:string){
 const kinds=id==='enroll'?['students','leads']:(id==='request'||id==='approval')?['students']:['leads'];
 return rows.filter(x=>x.campusId===campus&&kinds.includes(x.kind)&&String(x.name).toLowerCase().includes(query.toLowerCase())).slice(0,25);
}
