import type {RecordData as R} from './training.ts';
import {historicalFacts} from './historical-theory.ts';
import {decisionFor} from './management.ts';

// Never persist a second, independently editable current stage.
const phases=new Map<string,[number,string]>([
 ['Enrolled',[0,'Enrolled']],['Classroom',[1,'Classroom / Theory']],['Theory',[1,'Classroom / Theory']],
 ['Waiting for permit',[2,'Awaiting permit']],['Permit pending',[2,'Awaiting permit']],
 ['Yard',[3,'Yard / Range training']],['Road',[4,'Road training']],
 ['Test preparation',[5,'Test preparation']],['Testing',[5,'Testing']],['Training complete',[5,'Training complete']]
]);
export function studentLifecycle(s:R,records:R[]=[]){
 const facts=historicalFacts(s,records);
 const has=(category:string)=>facts.some(f=>f.category===category);
 const school=decisionFor(records,s,'School graduation')?.next;
 const license=decisionFor(records,s,'CDL issuance')?.next;
 const certificate=has('School graduation certificate');
 const graduated=school?school==='Graduated':certificate||s.status==='Graduated';
 const issued=license?license==='Issued':has('CDL issued');
 const passed=s.testResult==='Passed'||has('DMV exam passed');
 const phase=s.status==='Graduated'&&!graduated?'Graduation reopened for correction':s.status;
 const [index,label]=phases.get(phase)??[0,phase||'Enrollment pending'];
 const paused=['Suspended','On hold','On Hold','Withdrawn'].includes(s.status);
 const graduateLabel=issued?'Graduated — CDL obtained':passed?'Graduated — DMV passed, CDL unconfirmed':'Graduated — testing pending';
 return {graduated,issued,passed,certificate,school,paused,phase,
  index:graduated?6:index,label:paused?phase:graduated?graduateLabel:label};
}
