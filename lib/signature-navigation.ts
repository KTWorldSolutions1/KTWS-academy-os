import {enterpriseSections} from './academy-enterprise.ts';
import type {SchoolPage,SchoolSection} from './simple-navigation.ts';

/** Every permitted original page has a single sidebar home, separate from
 * contextual department shortcuts and the searchable All tools directory. */
export const signatureDirectPages = ['courses','calendar','students','yard-rotation','closeout'];
export type SignatureGroup = {id:string;name:string;enterprise:boolean;pages:SchoolPage[];landing?:string};
export function signatureGroups(navigation:SchoolSection[],role:string):SignatureGroup[]{
 const available=new Map(navigation.flatMap(s=>s.pages).map(p=>[p.id,p]));
 const used=new Set(signatureDirectPages);
 const take=(ids:string[])=>ids.flatMap(id=>{
  const page=available.get(id);
  if(!page||used.has(id))return [];
  used.add(id);return [id==='finance'?{...page,help:'Search posted student tuition, receipts, historical credits and outstanding balances'}:page];
 });
 const groups:SignatureGroup[]=enterpriseSections.filter(s=>s.roles.includes(role)).map(s=>{
  const pages=take(s.tools);
  // Open the actual relationship/referral/event tool, not a generic work queue.
  const preferred:Record<string,string[]>= {outreach:['growth','partners'],research:['school-knowledge'],finance:['finance','student-payments'],hr:['staff']};
  const landing=preferred[s.id]?.find(id=>pages.some(p=>p.id===id));
  return {id:s.id,name:s.id==='research'?'Document Center':s.name,enterprise:true,pages,landing};
 });
 // The remaining instructional, compliance, settings and role-specific tools
 // must stay reachable without permission changes or duplicated sidebar links.
 for(const s of navigation){
  const pages=take(s.pages.map(p=>p.id));
  if(pages.length)groups.push({id:'tools-'+s.id,name:s.id==='training'?'Training & Compliance':s.label,enterprise:false,pages});
 }
 return groups;
}
