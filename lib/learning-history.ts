export type Attempt={employee:string;actor:string;completed:number;recorded:string};
// Input is the authorized response history for exactly one document revision.
export function responseSummary(history:Attempt[]){
 const groups=new Map<string,{employee:string;actor:string;latest:string;attempts:number;completed:boolean}>();
 for(const response of history){
  if(!response.employee)continue;
  const row=groups.get(response.employee)??{employee:response.employee,actor:response.actor,latest:response.recorded,attempts:0,completed:false};
  row.attempts++;
  row.completed ||= response.completed===1;
  if(response.recorded>row.latest){row.latest=response.recorded;row.actor=response.actor}
  groups.set(response.employee,row);
 }
 return Array.from(groups.values()).sort((a,b)=>Number(a.completed)-Number(b.completed)||b.latest.localeCompare(a.latest));
}
