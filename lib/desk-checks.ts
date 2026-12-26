import type {RecordData as R} from './training.ts';
import {campusTimeZone} from './communication-policy.ts';
export const rounds={
 Opening:['Review today’s appointments and staff coverage','Inspect reception and visitor access','Review outstanding handoffs and route urgent items'],
 Closing:['Review remaining visitors and departures','Secure student files and shared workstations','Transfer unresolved requests to the next shift']
};
export type Round=keyof typeof rounds;
export const deskTypes=Object.keys(rounds) as Round[];
export function deskDay(campus:R,now:string){
 const zone=campusTimeZone(campus);
 return zone?new Date(now).toLocaleDateString('en-CA',{timeZone:zone}):'';
}
export function deskId(campus:string,day:string,round:Round){return 'desk-'+campus+'-'+day+'-'+round}
export function deskUpdate(r:R,old:R|undefined,campus:R,now:string,actor:string){
 const round=r.round as Round,day=deskDay(campus,now);
 if(!day||campus.status!=='Active'||!deskTypes.includes(round)||r.campusId!==campus.id||r.id!==deskId(campus.id,day,round)||r.due!==day||r.section!=='office')return;
 const prior:R[]=old?.checks||[];
 if(old&&(old.round!==round||old.due!==day||old.status!=='Open'))return;
 const step=rounds[round][prior.length];
 if(!step||step!==r.confirmStep||r.linkedId||r.assignedTo||r.amount!=null)return;
 const checks=[...prior,{step,actor,at:now}];
 return {name:round+' checklist · '+day,round,checks,status:checks.length===rounds[round].length?'Complete':'Open',details:checks.map(x=>x.step).join('\n')};
}
