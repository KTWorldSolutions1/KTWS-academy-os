import type {SchoolSection} from './simple-navigation.ts';
import {activeSessions, instructionHours, type RecordData} from './training.ts';

export function helpMatches(question:string, navigation:SchoolSection[], records:RecordData[]){
 const words=question.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>2&&!['the','how','can','for','with','where','find','show','please','student'].includes(w))||[];
 const pages=navigation.flatMap(s=>s.pages);
 const matches=pages.map(p=>({...p,score:words.filter(w=>(p.label+' '+p.help).toLowerCase().includes(w)).length})).filter(p=>p.score).sort((a,b)=>b.score-a.score).slice(0,4);
 const students=pages.some(p=>p.id==='students')&&words.length?records.filter(r=>r.kind==='students'&&words.some(w=>(r.name+' '+(r.studentNumber||'')).toLowerCase().split(/[^a-z0-9]+/).includes(w))).slice(0,5):[];
 return {pages:matches,students,signOut:/\b(sign\s*out|log\s*out|logout)\b/i.test(question)};
}
export function studentHelpSummary(student:RecordData){
 if(!Array.isArray(student.sessions))return 'Training details are not available to your role. Open the profile for the information you may access.';
 const sessions=activeSessions(student).filter((s:any)=>['Present','Late','Left early'].includes(s.attendance));
 const hours=(test:(s:any)=>boolean)=>sessions.filter(test).reduce((sum:number,s:any)=>sum+Number(s.hours||0),0);
 return `Saved records: ${instructionHours(student,'Classroom')} classroom hours; ${hours(s=>s.phase==='Yard')} field hours (including yard observation); ${hours(s=>s.phase==='Road'&&s.mode==='Student driving'&&s.studentOperatedVehicle===true)} actual road driving hours; ${hours(s=>s.phase==='Road'&&s.mode==='Observation')} road observation hours. Stage: ${student.status}. These totals do not certify testing readiness.`;
}
