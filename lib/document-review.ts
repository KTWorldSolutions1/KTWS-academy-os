import {validCalendarDay} from './group-plan.ts';
const types:[RegExp,string][]=[
 [/medical examiner|medical certificate/i,'Medical qualification evidence'],
 [/learner.?s? permit|commercial learner|\bCLP\b/i,'Commercial learner permit'],
 [/motor vehicle record|driving history|\bMVR\b/i,'Driver record'],
 [/drug screen|drug test|substance screening/i,'Drug screen result'],
 [/authorization for training|funding authorization|individual training account/i,'Funding authorization'],
 [/enrollment agreement/i,'Enrollment agreement'],
 [/driver.?s? licen[cs]e/i,'Driver license']
];
export function reviewDocument(text:string,selected:string,day:string){
 const body=text.slice(0,50000);
 const categories=types.filter(([pattern])=>pattern.test(body)).map(([,name])=>name);
 const match=body.match(/\b(?:exp(?:ires|iration)?(?: date)?|valid through)[.:\s-]*(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/i);
 const expiry=match&&[match[3],match[1].padStart(2,'0'),match[2].padStart(2,'0')].join('-');
 return {categories,discrepancy:categories.length>0&&!categories.includes(selected),expiry:validCalendarDay(expiry)?expiry:null,expired:validCalendarDay(expiry)&&expiry<day};
}
