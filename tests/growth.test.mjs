import assert from 'node:assert/strict';
import {validateGrowth,preserveGrowth,referralBundle,linkReferralBundle,growthLinkProblem,sourcePerformance,possibleDuplicate,dueGrowth,contactAvailability,partnershipQueue} from '../lib/growth.ts';
import {studentPlan} from '../lib/operations.ts';
const day='2026-10-07',partner={id:'p',kind:'partners',name:'Fictional employer',status:'Prospect',campusId:'a',owner:'Admissions',relationshipStage:'Contacted',nextContact:day,touchpoints:[]};
const referral={id:'r',kind:'referrals',name:'Referred applicant',status:'Received',campusId:'a',partnerId:'p',owner:'Admissions',followUp:day,contactPermission:true,permissionNote:'Applicant approved a school contact.',email:'applicant@example.test',preferredClassId:'c'};
const cls={id:'c',kind:'classes',name:'October class',status:'Open for enrollment',campusId:'a'};
assert.equal(validateGrowth(partner),null);
assert.equal(validateGrowth({...partner,type:'Employer',hiresNewGraduates:'Not verified',externalSchoolEligibility:'Not verified',conditionalLetterProcess:'Not verified'}),null);
assert.match(validateGrowth({...partner,type:'Employer',conditionalLetterProcess:'Confirmed'}),/source and verification date/);
assert.equal(validateGrowth({...partner,type:'Employer',conditionalLetterProcess:'Confirmed',eligibilitySource:'Fictional recruiter phone interview',requirementsLastVerified:'2026-10-19'}),null);
assert.match(validateGrowth({...partner,type:'Employer',conditionalLetterProcess:'Guaranteed'}),/verified employer eligibility/);
assert.match(validateGrowth({...partner,type:'Employer',requirementsLastVerified:'2026-02-30'}),/valid date/);
assert.equal(validateGrowth(referral),null);assert.match(validateGrowth({...referral,followUp:'2026-02-30'}),/valid follow-up/);
const bundle=referralBundle(referral,partner,day,['l','t']),all=[partner,cls,...bundle];for(const r of bundle){assert.equal(validateGrowth(r),null);assert.equal(growthLinkProblem(r,all),null);}
assert.equal(bundle[1].status,'New inquiry');assert.equal(bundle[1].preferredClassId,'c');assert.equal(bundle[2].personId,'l');assert.equal(bundle.some(r=>r.kind==='students'),false);
assert.match(validateGrowth({...bundle[0],contactPermission:false}),/permission/);assert.match(growthLinkProblem({...referral,partnerId:'missing'},all),/organization/);assert.match(growthLinkProblem({...referral,campusId:'other'},all),/same campus/);
const second={...bundle[1],id:'duplicate'};assert.match(growthLinkProblem(bundle[0],[...all,second]),/already/);
assert.match(growthLinkProblem({...bundle[1],eventId:'missing'},all),/event/);
const existing={id:'old',kind:'leads',name:'Applicant',status:'Contacted',campusId:'a',source:'Original website',partnerId:'original',email:'applicant@example.test'};
const linked=linkReferralBundle(referral,existing,day,'t2');assert.equal(linked[1].source,'Original website');assert.equal(linked[1].partnerId,'original');assert.equal(growthLinkProblem(linked[0],[partner,cls,...linked]),null);assert.equal(growthLinkProblem(linked[1],[partner,cls,...linked]),null);
assert.equal(possibleDuplicate([existing],{...referral,email:'APPLICANT@EXAMPLE.TEST'}).length,1);assert.equal(possibleDuplicate([{...existing,email:'',phone:'(336) 555-0199'}],{...referral,email:'',phone:'3365550199'}).length,1);
const point={id:'x',date:day,channel:'Call',summary:'A meeting was requested.'},logged={...partner,touchpoints:[point]};assert.equal(validateGrowth(logged),null);assert.equal(preserveGrowth(partner,logged),null);assert.match(preserveGrowth(logged,partner),/cannot/);assert.match(preserveGrowth(logged,{...logged,touchpoints:[{...point,summary:'Changed'}]}),/cannot/);
assert.match(validateGrowth({...partner,estimatedSeats:1.5}),/whole number/);
const event={id:'e',kind:'appointments',name:'Open house',status:'Completed',outreachEvent:true,type:'Recruiting event',budget:300,actualCost:200,actualAttendance:10,outcome:'Three inquiries captured.',followUp:day};assert.equal(validateGrowth(event),null);assert.match(validateGrowth({...event,outcome:''}),/outcome/);assert.match(validateGrowth({...event,actualAttendance:2.5}),/whole numbers/);
const enrolled={id:'s',kind:'students',name:'Applicant',status:'Classroom',campusId:'a',sourceLead:'l',classId:'c',sessions:[],evaluations:[],assessments:[]};const performance=sourcePerformance([...all,enrolled],partner.id);assert.equal(performance.leads,1);assert.equal(performance.enrolled,1);assert.equal(performance.conversion,100);assert.equal(sourcePerformance([],partner.id).conversion,null);
assert.equal(dueGrowth([partner,referral,event],day).length,3);assert.equal(dueGrowth([{...partner,relationshipStage:'Paused'}],day).length,0);
const session={id:'session',date:day,phase:'Classroom',attendance:'Present',hours:2,instructor:'Trainer',skill:'Vehicle systems',mood:'yellow'},future={...session,id:'future',date:'2026-10-08',hours:5},booking={id:'b',kind:'appointments',name:'Orientation',status:'Scheduled',date:'2026-10-08',start:'09:00',personId:'l'},task={id:'case',kind:'tasks',name:'Orientation follow-up',status:'Open',personId:'l',due:day};
const plan=studentPlan({...enrolled,sessions:[session,future]},[cls,booking,task],day);assert.equal(plan.areas[0].hours,2);assert.equal(plan.areas[0].latest.id,'session');assert.equal(plan.bookings[0].id,'b');assert.equal(plan.tasks[0].id,'case');assert.equal(plan.cls.id,'c');
console.log('PASS: referral permission/atomic handoff, original-source preservation, duplicate matching, campus links, immutable contacts, event outcomes/costs, source attribution and connected student plans.');

const away={...partner,awayFrom:'2026-10-05',awayThrough:'2026-10-09',backupContact:'Backup rep',backupEmail:'backup@example.test',relationshipNotes:'Review funding paperwork.'};
assert.equal(validateGrowth(away),null);assert.equal(contactAvailability(away,day).away,true);assert.equal(contactAvailability(away,'2026-10-09').away,true);assert.equal(contactAvailability(away,'2026-10-10').away,false);assert.equal(contactAvailability(away,'2026-10-04').away,false);
assert.match(validateGrowth({...away,awayThrough:''}),/start and end/);assert.match(validateGrowth({...away,awayFrom:'2026-10-10'}),/in order/);assert.match(validateGrowth({...away,awayFrom:'2026-02-30'}),/valid contact absence/);assert.match(validateGrowth({...away,backupEmail:'bad'}),/backup contact email/);
assert.equal(partnershipQueue([away],day)[0].state,'Due');assert.equal(dueGrowth([away],day).length,1);assert.equal(partnershipQueue([{...away,nextContact:''}],day)[0].state,'Date needed');assert.equal(partnershipQueue([{...away,relationshipStage:'Closed'}],day).length,0);
console.log('PASS: inclusive contact absence dates, backup contacts and visible overdue relationship queue.');

// A legacy internal staff RSVP must never block routine school saves or count
// as a recruiting lead. Admission event links are still strictly validated.
const legacyRsvp={id:'response',kind:'outreach-responses',name:'RSVP',status:'Accept',campusId:'a',eventId:'outreach-proposal'};
const proposal={id:'outreach-proposal',kind:'outreach-events',name:'Proposal',status:'Proposed',campusId:'a'};
assert.equal(growthLinkProblem(legacyRsvp,[proposal,legacyRsvp]),null);
assert.match(growthLinkProblem({id:'l',kind:'leads',name:'Lead',status:'New inquiry',campusId:'a',eventId:proposal.id},[proposal]),/Lead event must exist/);
