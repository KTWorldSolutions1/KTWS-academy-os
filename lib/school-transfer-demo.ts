import type {RecordData as R} from './training.ts';
import {transferChecks,providerPaths,transferKind} from './school-transfers.ts';
export const TRANSFER_DEMO_BATCH='DEMO · Partner school truck repair';
export const TRANSFER_DEMO_CAMPUS='demo-campus-1';
/** Fictional management-only cases. Never write these to the real school's database. */
export function transferDemoRecords():R[]{
 const all:R[]=[];
 for(let i=1;i<=10;i++){
  const n=String(i).padStart(2,'0'),studentId='demo-transfer-student-'+n;
  const released=i<=6,providerPath=released?providerPaths[0]:'';
  const reported={theory:50,range:50,driving:4+(i%4)*2,observation:8+(i%4)*4,night:i%3===0?1:0};
  const checks=Object.fromEntries(Object.keys(transferChecks).map(k=>[k,released||!['dmv','tpr','insurance'].includes(k)]));
  all.push({id:studentId,kind:'students',name:'Transfer Student '+n+' · FICTIONAL',status:released?'Road':'Enrollment pending',program:'Class A',campusId:TRANSFER_DEMO_CAMPUS,studentNumber:'DEMO-XFER-'+n,cohort:TRANSFER_DEMO_BATCH,targetTheory:50,targetYard:50,targetRoadDriving:20,targetRoadObservation:40,targetNightDriving:3,sessions:[],documents:[],assessments:[],evaluations:[],notes:[],demoOnly:true},
   {id:'demo-transfer-case-'+n,kind:transferKind,name:'DEMO · Handoff '+n,studentId,campusId:TRANSFER_DEMO_CAMPUS,originSchool:'Fictional partner CDL academy',batchRef:TRANSFER_DEMO_BATCH,status:released?'Released':'Hold',reported,accepted:released?{...reported}:{theory:0,range:0,driving:0,observation:0,night:0},checks,providerPath,dmvRef:released?'FICTIONAL DMV review '+n:'',providerRef:released?'FICTIONAL provider plan '+n:'',agreementRef:'FICTIONAL agreement batch 01',originalStart:'2026-10-26',creditCutoff:'2026-11-20',quotedAmount:650,paymentTerms:'Example only · Net 15 after invoicing',closeoutRef:'',notes:released?'Simulated DMV authorization; Lone Star would still need to deliver both federal BTW portions. No real approval.':'Awaiting simulated DMV disposition, ELDT plan and insurance confirmation. No training may be scheduled.',revision:1,reviewedBy:'Fictional campus manager',reviewedAt:'2026-11-28T15:00:00Z',demoOnly:true});
 }
 return all;
}
export function demoReleaseExample(records:R[]){
 const held=records.find(r=>r.kind===transferKind&&r.demoOnly&&r.id==='demo-transfer-case-07'&&r.status==='Hold');
 if(!held)return null;
 return {...held,status:'Released',accepted:{...held.reported},checks:Object.fromEntries(Object.keys(transferChecks).map(k=>[k,true])),providerPath:providerPaths[0],dmvRef:'FICTIONAL DMV approval for demonstration',providerRef:'FICTIONAL same-provider range and road plan',agreementRef:'FICTIONAL signed school agreement and insurance review',notes:'Simulation only. No actual approval, certification, training credit or payment was granted.'};
}
export const TRANSFER_DEMO_ENTRY='school-transfers';
