import type {RecordData as R} from './training.ts';

export const NC_CLASS_A = {
 state:'NC', total:160, theory:50, field:50, highwayDriving:20, highwayObservation:40, nightDriving:3, minimumWeeks:4,
 source:'19A NCAC 03J .0306(a)',
 url:'https://reports.oah.state.nc.us/ncac/title%2019a%20-%20transportation/chapter%2003%20-%20division%20of%20motor%20vehicles/chapter%2003%20rules.pdf',
} as const;
export const TX_CLASS_A = {
 state:'TX', total:180, source:'Lone Star published Class A program; 40 TAC §807.321 and 49 CFR Part 380',
 url:'https://lonestar-tda.com/programs/cdl-a-training/',
 ruleUrl:'https://www.law.cornell.edu/regulations/texas/40-Tex-Admin-Code-SS-807-321',
 // The May 2022 school catalog is historical, not a current approval of these splits.
 historicalCatalog:{theory:54,field:61,roadAndTrack:58,testing:3,placement:4,url:'https://lonestar-tda.com/wp-content/uploads/2022/05/Lone-Star-Catalog.pdf'},
} as const;
export function isClassA(program:unknown){return /^(?:class\\s*a(?:\\s*cdl)?|cdl\\s*class\\s*a|cdl\\s*a|cdla)(?:\\s*$|\\s*[•–-])/i.test(String(program||'').trim());}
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
 if(p?.state==='TX')return {theoryHours:'',yardHours:'',roadHours:'',programHours:180,roadDrivingHours:'',roadObservationHours:'',nightDrivingHours:'',otherProgramHours:''};
 return {theoryHours:50,yardHours:50,roadHours:60,programHours:'',roadDrivingHours:'',roadObservationHours:'',nightDrivingHours:'',otherProgramHours:''};
}
const entered=(v:unknown)=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
export function texasPlanComplete(c:R){
 return [c.theoryHours,c.yardHours,c.roadHours,c.otherProgramHours].every(entered)&&Number(c.theoryHours)+Number(c.yardHours)+Number(c.roadHours)+Number(c.otherProgramHours)===180;
}
export function studentPlanningTargets(c:R,records:R[]){
 const p=classAPolicy(c,records);
 if(p?.state==='NC')return {targetTheory:50,targetYard:50,targetRoad:60,targetProgramHours:160,targetRoadDriving:20,targetRoadObservation:40,targetNightDriving:3};
 if(p?.state==='TX')return {targetProgramHours:180,targetTheory:texasPlanComplete(c)?c.theoryHours:'',targetYard:texasPlanComplete(c)?c.yardHours:'',targetRoad:texasPlanComplete(c)?c.roadHours:'',targetOtherProgramHours:texasPlanComplete(c)?c.otherProgramHours:'',...(texasPlanComplete(c)&&entered(c.roadDrivingHours)?{targetRoadDriving:c.roadDrivingHours}:{}),...(texasPlanComplete(c)&&entered(c.roadObservationHours)?{targetRoadObservation:c.roadObservationHours}:{}),...(texasPlanComplete(c)&&entered(c.nightDrivingHours)?{targetNightDriving:c.nightDrivingHours}:{})};
 return {targetTheory:c.theoryHours,targetYard:c.yardHours,targetRoad:c.roadHours};
}
