import type {RecordData as R} from '../../lib/training';
import {filingCategories,mailTypes} from '../../lib/office-mail';

export function Correspondence({edit,rows,set,manager,route}:{edit:R;rows:R[];set:(x:R)=>void;manager:boolean;route:(page:string,id?:string)=>void}){
 const recipient=rows.find(x=>x.id===edit.linkedId&&x.campusId===edit.campusId);
 const filing=['Document request','Signature request'].includes(edit.category);
 const options=filingCategories.filter(c=>edit.category!=='Signature request'||['Signed contract','Enrollment agreement','Information release authorization','Student portal authorization'].includes(c));
 const files=recipient?.documents?.filter((x:R)=>x.verified===true&&x.key&&x.category===edit.requestedFile)||[];
 return <>
 <label>Correspondence category<select disabled={!!edit.revision} value={edit.category||''} onChange={e=>set({...edit,category:e.target.value,requestedFile:'',fileKey:''})}><option value="">Choose category</option>{mailTypes.map(x=><option key={x}>{x}</option>)}</select></label>
 {filing&&<label>Document category<select disabled={!!edit.revision} value={edit.requestedFile||''} onChange={e=>set({...edit,requestedFile:e.target.value,fileKey:''})}><option value="">Choose document</option>{options.map(x=><option key={x}>{x}</option>)}</select></label>}
 {recipient&&<button onClick={()=>route(recipient.kind,recipient.id)}>Open {recipient.name}</button>}
 <p>Internal tracking only. Use the authorized communication workflow for delivery. Store originals in the student file.</p>
 {filing&&manager&&edit.status==='Complete'&&<>
 <label>Verified student file<select value={edit.fileKey||''} onChange={e=>set({...edit,fileKey:e.target.value,signatureChecked:false})}><option value="">Select a verified original</option>{files.map((x:R)=><option key={x.key} value={x.key}>{x.name||x.category} · {x.verifiedAt||x.uploadedAt||x.key.slice(-6)}</option>)}</select></label>
 {edit.category==='Signature request'&&<label><input type="checkbox" checked={!!edit.signatureChecked} onChange={e=>set({...edit,signatureChecked:e.target.checked})}/>I inspected the signature on the verified original</label>}</>}
 {manager&&['Complete','Cancelled'].includes(edit.status)&&<label>Decision and outcome<textarea value={edit.outcome||''} onChange={e=>set({...edit,outcome:e.target.value})}/></label>}
 {edit.mailHistory&&<details><summary>Correspondence history · {edit.mailHistory.length}</summary>
 {edit.mailHistory.map((h:R,i:number)=><article key={i}><strong>{h.status} · {h.at}</strong><p>{h.actor} · {rows.find(x=>x.id===h.assignedTo)?.name||'Prior employee'} · due {h.due}</p><p>{h.details} {h.outcome} {h.filed?'Verified file linked':''}</p></article>)}</details>}
 </>
}
