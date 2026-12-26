import type {RecordData as R} from './training.ts';
import {ALL_STUDY_AREAS} from './learning-diagnostics.ts';
/** A practice quiz builder that only reuses instructor-reviewed questions.
 * It never fabricates answers from lesson titles or unlicensed vendor material.
 * Instructors must review and publish the draft themselves. */
export function availableReviewedQuestions(records:R[],campusId:string,program='Class A',subject='General Knowledge'){
 const chosen=new Map<string,any>();
 for(const bank of records){
  if(bank.kind!=='quizzes'||bank.status!=='Active'||bank.campusId!==campusId
   ||bank.program!==program||!Array.isArray(bank.questions))continue;
  for(const question of bank.questions){
   if((question.subject||bank.subject||'Other')!==subject||!question.objective?.trim())continue;
   if(!Array.isArray(question.options)||question.options.length<2||!question.options.every((option:any)=>typeof option==='string'&&option.trim()))continue;
   const keyValue=question.correct??question.correctIndex;
   if(!['string','number'].includes(typeof keyValue)||!/^\d+$/.test(String(keyValue)))continue;
   const index=Number(keyValue);
   if(!Number.isInteger(index)||index<0||index>=question.options.length)continue;
   if(typeof question.prompt!=='string')continue;
   const key=question.prompt.trim().toLowerCase();
   if(key.length<12||chosen.has(key))continue;
   chosen.set(key,{...question,subject,objective:question.objective.trim()});
  }
 }
 return [...chosen.values()];
}
export function diagnosticPool(records:R[],campusId:string,program:string,subject:string,objectives?:string[]){
 const pool=availableReviewedQuestions(records,campusId,program,subject);
 if(!objectives)return pool;
 const targets=new Set(objectives.map(v=>v.trim().toLowerCase()));
 return pool.filter(q=>targets.has(q.objective.toLowerCase()));
}
export function createReviewedDiagnostic(records:R[],campusId:string,program:string,subject:string,count=10,options:{randomize?:boolean;objectives?:string[]}={}){
 if(!ALL_STUDY_AREAS.includes(subject))throw Error('Select a supported knowledge subject.');
 if(!Number.isSafeInteger(count)||count<3||count>30)throw Error('Choose 3 to 30 questions.');
 const pool=diagnosticPool(records,campusId,program,subject,options.objectives);
 if(options.randomize)for(let i=pool.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [pool[i],pool[j]]=[pool[j],pool[i]];
 }
 if(pool.length<3)throw Error('Add at least three instructor-reviewed, tagged questions to an active campus question bank before generating a diagnostic.');
 const selected=pool.slice(0,Math.max(3,Math.min(30,count,pool.length)));
 return {id:crypto.randomUUID(),kind:'quizzes',campusId,program,name:subject+' • instructor review practice',status:'Draft',phase:'Classroom',type:'Quiz',week:1,
  subject,studentPractice:false,generatedFromApprovedQuestionPool:true,generatedAt:new Date().toISOString(),questions:selected.map(q=>({...q,id:crypto.randomUUID(),correct:String(q.correct??q.correctIndex)}))
 };
}
/** Assemble a reviewable assessment from saved, active campus banks; never invent answers or grades. */
export function createReviewedTheoryDraft(records:R[],campusId:string,program='Class A'){
 const subjects=program==='Class A'?['General Knowledge','Air Brakes','Combination Vehicles']:['General Knowledge','Air Brakes'];
 const questions=subjects.flatMap(subject=>createReviewedDiagnostic(records,campusId,program,subject,10).questions);
 return {id:crypto.randomUUID(),kind:'quizzes',campusId,program,name:'Theory assessment — instructor review required',status:'Draft',phase:'Classroom',type:'Theory final',week:1,studentPractice:false,generatedFromApprovedQuestionPool:true,generatedAt:new Date().toISOString(),coverageReviewRequired:true,questions};
}
