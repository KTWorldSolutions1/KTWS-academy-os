import type {RecordData as R} from './training.ts';

export function prepareDraft(cid:string,contact:{name:string;email:string;phone:string},lead:R|undefined,existing:R|undefined,eid:string,newStudentId:string){
 const leadId=lead?.id||'';
 const student:R={...(existing||{id:newStudentId,kind:'students',name:contact.name.trim(),status:'Enrollment pending',sessions:[],evaluations:[],assessments:[],documents:[]}),campusId:cid,classId:'',enrollmentId:eid,enrollment360Draft:true,sourceLead:leadId||existing?.sourceLead||'',email:existing?.email||contact.email,phone:existing?.phone||contact.phone};
 const app:R={id:eid,kind:'enrollments',name:student.name+' — Enrollment 360',status:'Application review',campusId:cid,studentId:student.id,leadId,workflowVersion:'360',classId:'',fundingMethod:'Self-pay',fundingType:'Cash',tuition:'',deposit:0,checks:{}};
 const rows=[student,app];if(lead)rows.push({...lead,campusId:cid,studentId:student.id,status:'Application started'});
 return rows;
}
