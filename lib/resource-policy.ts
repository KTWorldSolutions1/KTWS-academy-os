export const resources:Record<string,string>={
 'getting-started':'Employee Getting Started',owner:'Owner and Executive','campus-manager':'Campus Manager','administrative-assistant':'Administrative Assistant','enrollment-specialist':'Enrollment Specialist','classroom-instructor':'Classroom Instructor','yard-road-instructor':'Yard and Road Instructor',finance:'Finance and Funding',student:'Student Portal Onboarding',manual:'Complete Master User Manual',executive:'Executive Demonstration',handoff:'Operational Handoff',inventory:'Master Capability Inventory',machine:'Machine-readable inventory',announcement:'Employee announcement',package:'Employee documentation ZIP'
};
export function resourceIds(role:string){
 if(role==='Student')return ['student'];
 const mapping:Record<string,string[]>={
 Owner:Object.keys(resources).filter(k=>!['getting-started','package'].includes(k)),
 'Campus manager':['campus-manager','administrative-assistant','enrollment-specialist','classroom-instructor','yard-road-instructor','finance','student','manual','handoff','announcement'],
 'Regional admin':['campus-manager','manual','announcement'],
 'Admin assistant':['administrative-assistant','finance'],
 'Enrollment specialist':['enrollment-specialist','finance'],
 'Front desk':[],
 Instructor:['classroom-instructor','yard-road-instructor']
 };
 return Object.hasOwn(mapping,role)?['getting-started',...mapping[role],'package']:[];
}
export const pdfOnly=['manual'];
export const single:Record<string,string>={package:'zip',machine:'json',announcement:'txt'};
