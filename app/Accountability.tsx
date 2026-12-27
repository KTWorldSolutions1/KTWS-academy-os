import {PacketActions} from './training-packet';
import {useState,useEffect} from 'react';
import {activities,concerns,minutes} from '../lib/accountability';

export default function Accountability({campusId,onPost}:{campusId?:string;onPost?:()=>Promise<any>}){
 const [caseNote,caseWrite]=useState('');
 const [correction,edit]=useState({id:'',index:-1,seconds:'',reason:''});
 const [learner,setLearner]=useState(''),[notice,say]=useState('');
 const portal=!campusId;
 const [data,set]=useState<any>(),[error,warn]=useState(''),[busy,lock]=useState(false),[lesson,pick]=useState(''),[activity,choose]=useState('Observation'),[note,write]=useState(''),[confirm,attest]=useState(false),[target,select]=useState(''),[category,classify]=useState('Correction'),[date,day]=useState(''),[who,person]=useState(''),[status,change]=useState('Investigating');
 async function act(op='list',r?:any){
  lock(true);warn('');
  async function call(input:any){
   const res=await fetch('/api/academy-one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'accountability',campusId,...input})});
   const json=await res.json();if(!res.ok)throw Error(json.error||'Request failed');
   return json;
  }
  try{
   if(op!=='list'){
    say('');
    if(op==='post'){
     const res=await fetch('/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({records:[{id:r.student}],verifiedTimer:{id:r.id,revision:r.revision,confirmed:true}})});
     if(!res.ok)throw Error((await res.json()).error||'Unable to post attendance.');
     say('Saved to the student training record. Reopen Attendance to review.');await onPost?.();
    }else await call({op,id:r?.id||target,revision:r?.revision,lesson,activity,confirm:!!r?.sign,authorized:confirm,index:correction.index,seconds:correction.seconds.trim()?Number(correction.seconds):null,note:['propose','approveCorrection','rejectCorrection'].includes(op)?correction.reason:op==='case'?caseNote:note,category:r?.ack?'Acknowledged':category,state:status,enabled:!data.enabled});
    write('');attest(false);select('');edit({id:'',index:-1,seconds:'',reason:''});
   }
   set(await call({op:'list'}));
  }catch(e:any){warn(e.message+' Refresh before retrying.')}finally{lock(false)}
 }
 useEffect(()=>{void act()},[campusId]);
 const [tick,tock]=useState(0);
 useEffect(()=>{tock(0);const start=Date.now();const id=setInterval(()=>tock(Date.now()-start),1000);return ()=>clearInterval(id)},[data]);
 const sessions:any[]=data?.sessions||[],cases:any[]=data?.cases||[];
 const blocks=(data?.lessons||[]).filter((l:any)=>l.employee===data?.employee);
 const block=blocks.find((l:any)=>l.id===lesson);
 const active=sessions.find(r=>r.employee===data?.employee&&['Running','Paused'].includes(r.state));
 const shown=sessions.filter(x=>x===active||(!date||x.day===date)&&(!who||x.student===who)).sort((a,b)=>Number(b===active)-Number(a===active));
 const verified=shown.filter(x=>x.state==='Verified');
 const totals=(key:string)=>minutes(verified.reduce((n,x)=>n+x.time[key],0));
 const students=new Map<string,string>(sessions.map(r=>[r.student,r.name]));
 const stamp=(x:string)=>new Date(x).toLocaleString('en-US',{timeZone:data.zone});
 async function csv(){
  lock(true);warn('');
  try{
  const response=await fetch('/api/academy-one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'accountability',op:'export',campusId,date,student:who})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Unable to prepare export.');
  const keys=['day','student','employee','lesson','unit','id','revision'];
  const measures=['driving','road','range','observation','waiting','other','paused','breaks'];
  const escape=(v:any)=>'"'+String(v).replace(/^([\s=+@-])/,"'$1").replaceAll('"','""')+'"';
  const rows=[[...keys,...measures.map(k=>k+'_ms'),'verified_at'],...data.rows.map((x:any)=>[...keys.map(k=>x[k]),...measures.map(k=>x.time[k]),x.verified])];
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(escape).join(',')).join('\r\n')],{type:'text/csv'}));
  const a=document.createElement('a');a.href=url;a.download='verified-instruction-'+data.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e:any){warn(e.message)}finally{lock(false)}
 }
 return <section aria-label="Training accountability" style={{minWidth:0,overflowWrap:'anywhere'}}>
 <h2>{portal?'Daily training statements':'Training accountability & verification'}</h2>
 <p>{portal?'Review your signed sessions and report corrections below.':'Choose your assigned block and activity. Finish with notes, verify, then review and post eligible minutes once.'}</p>
 {notice&&<p role="status">{notice}</p>}
 <button disabled={busy} onClick={()=>act()}>Refresh records</button>
 {error&&<p role="alert">{error}</p>}
 {data&&<fieldset disabled={busy} style={{border:0,padding:0,minWidth:0,display:'grid',gap:12,gridTemplateColumns:'minmax(0,1fr)'}}>
 {data.owner&&<button onClick={()=>{if(window.confirm('Change live capture availability for this campus?'))void act('pilot')}}>{data.enabled?'Disable':'Enable'} campus capture</button>}
 {!data.enabled&&<p>Live capture is inactive at this campus.</p>}
 {!portal&&data.enabled&&<>
 <p>Campus clock at refresh · {stamp(data.now)}. Use confirmed assignments from the training calendar.</p>
  {!blocks.length&&!active&&<p>No confirmed blocks assigned to you today. Check the training calendar with dispatch.</p>}
 {blocks.length>0&&<label>Choose student<select value={learner} onChange={e=>{setLearner(e.target.value);pick('')}}><option value="">All assigned students</option>{[...new Map<string,string>(blocks.map((l:any)=>[l.student,l.studentName])).entries()].map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>}
 <label>Training block<select style={{width:'100%'}} value={lesson} onChange={e=>pick(e.target.value)}><option value="">Select today’s block</option>{blocks.filter((l:any)=>!learner||l.student===learner).map((l:any)=><option key={l.id} value={l.id} disabled={l.employee!==data.employee}>{l.label}</option>)}</select></label>
  {block&&<p>{block.instructor} · {block.equipment||'No vehicle assigned'} · {block.phase}. Change assignments in Dispatch.</p>}
 <label>Activity for start or switch<select value={activity} onChange={e=>{choose(e.target.value);attest(false)}}>{activities.map(x=><option key={x} value={x}>{x==='Break'?'Break / off duty':x}</option>)}</select></label>
 <label>Student-visible notes for next action<textarea maxLength={1000} placeholder="Skills and assessment, interruptions, location and authorization, or progress and next steps" value={note} onChange={e=>{write(e.target.value);attest(false)}}/></label>
 <label><input type="checkbox" checked={confirm} onChange={e=>attest(e.target.checked)}/> I confirm supplemental site authorization if applicable. Site access is not guaranteed.</label>
 <button disabled={!block||!!active} onClick={()=>act('start')}>Start selected activity</button>
 </>}
 <div className="one-inline"><label>Statement date<input type="date" value={date} onChange={e=>day(e.target.value)}/></label>
 {!portal&&<label>Student<select value={who} onChange={e=>person(e.target.value)}><option value="">All visible students</option>{[...students].map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>}
 <button onClick={()=>{day('');person('')}}>All dates and records</button></div>
 <strong>{verified.length} verified sessions · minutes</strong>
 <p>Driving {totals('driving')} (range {totals('range')}, road {totals('road')}) · observation {totals('observation')} · waiting {totals('waiting')} · other {totals('other')} · pauses {totals('paused')} · interruptions and breaks {totals('breaks')}</p>
 {data.manager&&verified.length>0&&<button onClick={csv}>Download verified instructional CSV</button>}
 {!shown.length&&<p>No matching sessions.</p>}
 {shown.map(r=>{
 const e=r.events[0],last=r.events.at(-1),mine=!portal&&r.employee===data.employee;
 const ack=cases.some(x=>x.session===r.id&&x.category==='Acknowledged'&&x.events[0].at>=(r.events.filter((e:any)=>e.op==='approveCorrection').at(-1)?.at||r.events[0].at));
 return <article key={r.id} style={{borderTop:'1px solid currentColor',paddingBlock:12}}>
 <strong>{r.day} · {r.name} · {r.state} · {last.activity||last.state}</strong>
 <p>{e.start}–{e.end} · {e.phase} · {e.instructor} {e.vehicle} · attendance {r.attendance}</p>
 {r.state==='Running'&&<strong>Current activity · {minutes(Date.parse(data.now)-Date.parse(last.at)+tick)} min since start or resume. Refresh to check changes.</strong>}
 {mine&&r.posted&&<p>Posted to Attendance. Use Corrections for any changes.</p>}
 {mine&&r.hold&&<p>{r.hold}</p>}
 {mine&&r.preview&&<><p>Complete minutes only. Pauses, off-duty time and waiting are excluded. Check other activities separately.</p>
 {r.preview.map((x:any,i:number)=><p key={i}>{x.start}–{x.end} · {x.skill} · {x.mode} · {x.hours} h</p>)}
 <button onClick={()=>{if(window.confirm('Confirm these supervised intervals for '+r.name+' without duplicating other attendance?'))void act('post',r)}}>Post verified hours</button></>}
 <PacketActions name="digital-log" create={()=>[{title:'Digital Log | '+r.day,lines:[
 r.name+' | '+r.state+' | '+(r.posted?'Posted to attendance':'Not posted'),
 [e.instructor,e.vehicle,e.phase].filter(Boolean).join(' | '),
 'Driving '+minutes(r.time.driving)+' min | Observation '+minutes(r.time.observation)+' min | Paused '+minutes(r.time.paused)+' min',
 'Student acknowledgment '+(ack?'recorded':'not confirmed'),
 ...r.events.map((x:any)=>[stamp(x.at),x.op,x.activity,x.note,x.duration!=null?String(x.duration/1000)+' seconds':''].filter(Boolean).join(' | '))],bars:[]}]}/>
 <p>Minutes at refresh · driving {minutes(r.time.driving)} · observation {minutes(r.time.observation)} · waiting {minutes(r.time.waiting)} · paused {minutes(r.time.paused)}</p>
 {r.events.map((x:any,i:number)=><p key={i}>{stamp(x.at)} · {x.op} · {x.activity} {x.note} {x.duration!=null&&' · interval '+(x.index+1)+' · '+x.duration/1000+' seconds'}
 {mine&&!r.posted&&r.state==='Verified'&&last.op!=='propose'&&x.state==='Running'&&<button onClick={()=>edit({id:r.id,index:i,reason:'',seconds:''})}>Correct interval {i+1}</button>}</p>)}
 {data.manager&&!mine&&last.op==='propose'&&<button onClick={()=>edit({id:r.id,index:last.index,reason:'',seconds:''})}>Review correction</button>}
 {!portal&&correction.id===r.id&&<div>
 {mine&&<label>Corrected active seconds for interval {correction.index+1}<input type="number" min="0" step="1" value={correction.seconds} onChange={e=>edit({...correction,seconds:e.target.value})}/></label>}
 <label>Student-visible reason and evidence reference<textarea maxLength={1000} value={correction.reason} onChange={e=>edit({...correction,reason:e.target.value})}/></label>
 {mine?<button onClick={()=>act('propose',r)}>Propose duration correction</button>:<>
 <button onClick={()=>{if(window.confirm('Approve this duration change to the signed statement?'))void act('approveCorrection',r)}}>Approve correction</button>
 <button onClick={()=>act('rejectCorrection',r)}>Reject correction</button></>}
 <button onClick={()=>edit({...correction,id:''})}>Cancel review</button>
 </div>}
 {data.manager&&['Running','Paused','Completed'].includes(r.state)&&<button onClick={()=>{if(note.trim()&&window.confirm('Exclude this session from verification? The reason and original events will be preserved.'))void act('exclude',r)}} disabled={!note.trim()}>Exclude with documented reason</button>}
 {mine&&['Running','Paused'].includes(r.state)&&<div className="one-inline">
 {r.state==='Running'?<><button onClick={()=>act('pause',r)}>Pause</button><button onClick={()=>act('switch',r)}>Switch to {activity}</button></>:<button onClick={()=>act('resume',r)}>Resume</button>}
 <button onClick={()=>act('finish',r)}>Finish with assessment</button></div>}
 {mine&&r.state==='Completed'&&<button onClick={()=>{if(window.confirm('I supervised '+r.name+' and verify these activities and times as accurate. Sign with my account?'))void act('verify',{...r,sign:true})}}>Verify with progress notes</button>}
 {portal&&<>{ack?<p>Receipt acknowledged</p>:<button onClick={()=>act('respond',{...r,ack:true})}>Acknowledge receipt</button>}<button onClick={()=>select(r.id)}>Question this session</button></>}
 </article>})}
 {portal&&<>
 <h3>Confidential management review</h3><p>Acknowledgment only confirms receipt. You may still dispute a record. No response does not indicate agreement.</p>
 <label>Related session<select style={{width:'100%'}} value={target} onChange={e=>select(e.target.value)}><option value="">General concern</option>{sessions.map(r=><option key={r.id} value={r.id}>{stamp(r.events[0].at)} · {r.events[0].activity}</option>)}</select></label>
 <label>Concern<select value={category} onChange={e=>classify(e.target.value)}>{concerns.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Statement<textarea value={note} maxLength={1000} onChange={e=>write(e.target.value)}/></label>
 <button disabled={!note.trim()} onClick={()=>act('respond')}>Submit to management</button></>}
 {(portal||data.manager)&&cases.filter(x=>x.category!=='Acknowledged').map(r=><article key={r.id}>
 <h3>{r.category} · {r.state}</h3>
 <p>{students.get(r.student)||r.student} · {r.session||'General concern'}</p>
 {r.events.map((x:any,i:number)=><p key={i}>{stamp(x.at)} · {x.state} · {x.note}</p>)}
 {data.manager&&r.state!=='Resolved'&&(target===r.id?<><label>Investigation step<select value={status} onChange={e=>change(e.target.value)}>{['Investigating','Escalated','Corrective action','Student update','Resolved'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>{['Student update','Resolved'].includes(status)?'Student-visible response':'Private investigation notes'}<textarea maxLength={1000} value={caseNote} onChange={e=>caseWrite(e.target.value)}/></label>
 <button onClick={()=>act('case',r)}>Save investigation step</button></>:<button onClick={()=>{caseWrite('');change('Investigating');select(r.id)}}>Review case</button>)}
 </article>)}
 </fieldset>}
 </section>
}
