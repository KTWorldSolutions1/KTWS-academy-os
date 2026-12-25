import type {RecordData as R} from './training.ts';

export const NC_CLASS_A = {
 state:'NC', total:160, theory:50, field:50, highwayDriving:20, highwayObservation:40, nightDriving:3, minimumWeeks:4,
 source:'19A NCAC 03J .0306(a)',
 url:'https://reports.oah.state.nc.us/ncac/title%2019a%20-%20transportation/chapter%2003%20-%20division%20of%20motor%20vehicles/chapter%2003%20rules.pdf',
} as const;
export const TX_CLASS_A = {
 state:'TX', total:180, theory:54, field:61, roadAndTrack:58, testing:3, placement:4, source:'Lone Star published Class A program; 40 TAC §807.321 and 49 CFR Part 380',
 url:'https://lonestar-tda.com/programs/cdl-a-training/',
 ruleUrl:'https://www.law.cornell.edu/regulations/texas/40-Tex-Admin-Code-SS-807-321',
 // The campus manager confirmed on 2026-12-25 that the published 2022 allocation remains the approved Texas program.
 confirmedCatalog:{theory:54,field:61,roadAndTrack:58,testing:3,placement:4,url:'https://lonestar-tda.com/wp-content/uploads/2022/05/Lone-Star-Catalog.pdf'},
} as const;
export function isClassA(program:unknown){return /^(?:class\s*a(?:\s*cdl)?|cdl\s*class\s*a|cdl\s*a|cdla)(?:\s*$|\s*[•–-])/i.test(String(program||'').trim());}
export function campusState(c?:R){if(!c)return null;const explicit=String(c.state||'').trim().toUpperCase();if(explicit==='NC'||explicit==='NORTH CAROLINA')return 'NC';if(explicit==='TX'||explicit==='TEXAS')return 'TX';if(explicit)return null;
 const name=String(c.name||'').trim();if(/^greensboro(?:[ ,]+(?:nc|north carolina))?$/i.test(name))return 'NC';if(/^(?:dallas|mansfield)(?:[ ,]+(?:tx|texas))?$/i.test(name))return 'TX';return null;
}
export function classAPolicy(r:R,records:R[]=[]){if(!isClassA(r.program))return null;
 const cls=records.find(x=>x.kind==='classes'&&x.id===r.classId);
 const campus=records.find(x=>x.kind==='campuses'&&x.id===(r.campusId||cls?.campusId));
 // Never infer a campus from a student's state of residence.
 const state=campus?campusState(campus):null;
 return state==='NC'?NC_CLASS_A:state==='TX'?TX_CLASS_A:null;
}
export function classPlanningDefaults(r:R,records:R[]){
 const p=classAPolicy(r,records);
 if(p?.state==='NC')return {theoryHours:50,yardHours:50,roadHours:60,programHours:160,roadDrivingHours:20,roadObservationHours:40,nightDrivingHours:3,otherProgramHours:0};
 if(p?.state==='TX')return {theoryHours:54,yardHours:61,roadHours:58,programHours:180,roadDrivingHours:'',roadObservationHours:'',nightDrivingHours:'',otherProgramHours:7,testingHours:3,placementHours:4};
 return {theoryHours:50,yardHours:50,roadHours:60,programHours:'',roadDrivingHours:'',roadObservationHours:'',nightDrivingHours:'',otherProgramHours:''};
}
const entered=(v:unknown)=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
export function texasPlanComplete(c:R){
 return [c.theoryHours,c.yardHours,c.roadHours,c.otherProgramHours].every(entered)&&Number(c.theoryHours)===54&&Number(c.yardHours)===61&&Number(c.roadHours)===58&&Number(c.otherProgramHours)===7;
}
export function studentPlanningTargets(c:R,records:R[]){
 const p=classAPolicy(c,records);
 if(p?.state==='NC')return {targetTheory:50,targetYard:50,targetRoad:60,targetProgramHours:160,targetRoadDriving:20,targetRoadObservation:40,targetNightDriving:3};
 if(p?.state==='TX')return {targetProgramHours:180,targetTheory:54,targetYard:61,targetRoad:58,targetOtherProgramHours:7,targetTestingHours:3,targetPlacementHours:4};
 return {targetTheory:c.theoryHours,targetYard:c.yardHours,targetRoad:c.roadHours};
}

/** Texas catalog contact hours outside instruction; never count as BTW or theory. */
export const contactKind='program-contact-hours';
export const contactCategories=['Testing / retesting','Job placement assistance'] as const;
export function activeProgramContacts(student:R,records:R[]){
 const all=records.filter(r=>r.kind===contactKind&&r.studentId===student.id&&r.campusId===student.campusId);
 const voided=new Set(all.filter(r=>r.status==='Voided').map(r=>r.correctionOf));
 return all.filter(r=>r.status==='Verified'&&!voided.has(r.id));
}
export function programContactTotals(student:R,records:R[]){
 const all=activeProgramContacts(student,records);
 return {testing:all.filter(r=>r.category===contactCategories[0]).reduce((n,r)=>n+Number(r.hours),0),placement:all.filter(r=>r.category===contactCategories[1]).reduce((n,r)=>n+Number(r.hours),0)};
}
export function programContactProblem(r:R,old:R|undefined,records:R[],today:string){
 if(r.kind!==contactKind)return null;
 if(old)return 'Saved contact hour evidence is immutable. Void it with a reason and record the correction.';
 const student=records.find(s=>s.kind==='students'&&s.id===r.studentId);
 if(!student||!student.campusId||student.campusId!==r.campusId||classAPolicy(student,records)?.state!=='TX')return 'Choose a Texas Class A student in the same campus.';
 if(r.status==='Voided'){
  const orig=activeProgramContacts(student,records.filter(x=>x.id!==r.id)).find(x=>x.id===r.correctionOf);
  return orig&&typeof r.notes==='string'&&r.notes.trim().length>=10&&r.notes.length<=1500?null:'Choose active contact evidence and provide a correction reason.';
 }
 if(r.status!=='Verified'||!contactCategories.includes(r.category)||typeof r.notes!=='string'||r.notes.trim().length<10||r.notes.length>1500||typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||r.date>today||isNaN(Date.parse(r.date))||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.end)||r.end<=r.start)return 'Record an actual past date, start/end, category and contact-hour evidence.';
 const minutes=(v:string)=>Number(v.slice(0,2))*60+Number(v.slice(3)),breakMinutes=Number(r.breakMinutes||0),hours=(minutes(r.end)-minutes(r.start)-breakMinutes)/60;
 if(!Number.isFinite(r.hours)||!Number.isInteger(breakMinutes)||breakMinutes<0||hours<=0||hours>12||Math.abs(r.hours-hours)>.005)return 'Contact hours must equal actual recorded time after breaks.';
 const sessions=student.sessions||[],superseded=new Set(sessions.map((s:any)=>s.correctionOf).filter(Boolean));
 const daily=sessions.filter((s:any)=>!superseded.has(s.id)&&['Present','Late','Left early'].includes(s.attendance)&&s.date===r.date);
 if(daily.some((s:any)=>!s.start||!s.end||r.start<s.end&&s.start<r.end))return 'Training on this date overlaps or lacks exact times. Reconcile the training evidence first.';
 const other=activeProgramContacts(student,records).filter(x=>x.id!==r.id&&x.date===r.date);
 if(other.some(x=>r.start<x.end&&x.start<r.end))return 'Contact evidence overlaps another recorded contact session.';
 if(daily.reduce((n:number,x:any)=>n+Number(x.hours||0),0)+other.reduce((n,x)=>n+Number(x.hours||0),0)+hours>12.005)return 'Combined training and contact hours cannot exceed 12 hours on one day.';
 return null;
}
