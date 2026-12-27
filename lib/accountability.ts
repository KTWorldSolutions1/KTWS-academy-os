export const driving=['Range driving','Public road','Night driving','Straight-line backing','Offset backing','90-degree backing','Supplemental driving'];
export const activities=[...driving,'Coupling and uncoupling','Pre-trip inspection','Classroom instruction','Instructor demonstration','Observation','Mock examination','Supplemental testing location','Waiting for equipment','Break','Weather interruption','Equipment breakdown','Other documented activity'];
export const concerns=['Correction','Disputed duration','Insufficient truck time','Excessive waiting','Scheduling concerns','Instructor conduct','Alleged favoritism','Equipment availability','Training quality','Testing readiness','Testing delays','Record inaccuracies','Other concerns'];
export function accountTime(events:any[],until:string){
 const out={range:0,road:0,observation:0,waiting:0,other:0,breaks:0,paused:0,driving:0};
 for(let i=0;i<events.length;i++){
  const e=events[i];
  if(!['Running','Paused'].includes(e.state))continue;
  const original=Math.max(0,Date.parse(events[i+1]?.at||until)-Date.parse(e.at));
  const decision=events.filter(x=>x.op==='approveCorrection'&&x.index===i).at(-1);
  const ms=decision?Math.min(original,decision.duration):original;
  if(e.state==='Paused')out.paused+=ms;
  else if(driving.includes(e.activity)){
   out.driving+=ms;
   if(e.phase==='Road')out.road+=ms;else out.range+=ms;
  }else if(e.activity==='Observation')out.observation+=ms;
  else if(e.activity==='Waiting for equipment')out.waiting+=ms;
  else if(['Break','Equipment breakdown','Weather interruption'].includes(e.activity))out.breaks+=ms;
  else out.other+=ms;
 }
 return out;
}
export const minutes=(ms:number)=>(ms/60000).toFixed(1);
export function activityIssue(activity:string,phase:string,unit:string){
 if(!activities.includes(activity))return 'Choose an activity.';
 if(driving.includes(activity)&&(!unit||!['Road','Yard'].includes(phase)))return 'Driving requires an assigned vehicle and range or road block.';
 if(['Public road','Night driving'].includes(activity)&&phase!=='Road')return 'Choose a road assignment.';
 if([driving[0],...driving.slice(3,6)].includes(activity)&&phase!=='Yard')return 'Choose a range assignment.';
 if(activity==='Classroom instruction'&&phase!=='Classroom')return 'Choose a classroom block.';
 return '';
}
