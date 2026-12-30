import {useState} from 'react';
import {dutyRestId,dutyRestKind,dutyRestRecord} from '../lib/duty-grid';
import type {RecordData as R} from '../lib/training';
export default function DutyRestEditor({student,records,day,saveMany,busy}:{student:R;records:R[];day:string;saveMany:(r:R[])=>Promise<boolean>;busy:boolean}){
 const saved=dutyRestRecord(student,records,day);
 const [editing,setEditing]=useState(false),[intervals,setIntervals]=useState<any[]>([]),[reference,setReference]=useState(''),[confirm,setConfirm]=useState(false),[revision,setRevision]=useState<number>(),[message,say]=useState('');
 const change=(i:number,k:string,v:string)=>{setIntervals(old=>old.map((row,n)=>n===i?{...row,[k]:v}:row));setConfirm(false);};
 function open(){setIntervals(saved?.intervals?.map((x:any)=>({...x}))||[]);setReference('');setConfirm(false);setRevision(saved?.revision);setEditing(true);say('');}
 async function save(){if(!confirm||saved?.revision!==revision)return say('Log changed. Reopen before saving.');
  const ok=await saveMany([{id:dutyRestId(student.id,day),kind:dutyRestKind,name:'Reviewed rest status',status:'Reviewed',studentId:student.id,campusId:student.campusId,date:day,intervals,reference,confirm,revision}]);
  if(ok){setEditing(false);say('Reviewed rest status saved without training credit.');}else say('Not saved. Review the workspace warning.');
 }
 return <div className="duty-rest-editor">
  {!editing?<button onClick={open}>{saved?'Edit off-duty / sleeper berth':'Record off-duty / sleeper berth'}</button>:<>
   <h4>Document actual non-training status</h4><p>Use the original log or confirmed actual times. Split training windows first if a break is inside one.</p>
   {intervals.map((row,i)=><div className="formgrid duty-segment" key={i}><label>Status<select value={row.status} onChange={e=>change(i,'status',e.target.value)}><option>Off Duty</option><option>Sleeper Berth</option></select></label>
   <label>Start (24h)<input type="time" value={row.start} onChange={e=>change(i,'start',e.target.value)}/></label><label>End (24h or 24:00)<input type="text" placeholder="HH:MM" value={row.end} onChange={e=>change(i,'end',e.target.value)}/></label><button onClick={()=>{setIntervals(old=>old.filter((_,n)=>n!==i));setConfirm(false);}}>Remove interval</button></div>)}
   <button disabled={intervals.length>=24} onClick={()=>{setIntervals(old=>[...old,{status:'Off Duty',start:'',end:''}]);setConfirm(false);}}>Add rest interval</button>
   <label>Source or correction reason<textarea maxLength={2000} value={reference} onChange={e=>{setReference(e.target.value);setConfirm(false);}}/></label>
   <label><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I verified these actual times and statuses against the source.</label>
   <div className="reportactions"><button className="primary" disabled={busy||!confirm||reference.trim().length<20} onClick={()=>void save()}>Save reviewed rest log</button><button onClick={()=>setEditing(false)}>Cancel</button></div>
  </>}{message&&<p role="status">{message}</p>}
 </div>;
}
