import {responseSummary,type Attempt} from '../lib/learning-history';
import {useEffect,useState} from 'react';
import type {RecordData as R} from '../lib/training';

export default function StaffLearning({policy}:{policy:R}){
 const [data,setData]=useState<any>(),[message,say]=useState(''),[busy,lock]=useState(false);
 const [read,confirm]=useState(false),[answer,choose]=useState(-1);
 const url='/api/staff-learning?policy='+encodeURIComponent(policy.id)+'&revision='+policy.revision;
 async function load(body?:any){
  lock(true);say('');
  try{
   if(body){
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await res.json();
    if(!res.ok)throw Error(result.error);
    say(result.published?'Question published.':result.completed?'Completion recorded.':'Review the procedure and try again.');
    choose(-1);confirm(false);
   }
   const res=await fetch(url,{cache:'no-store'}),latest=await res.json();
   if(!res.ok)throw Error(latest.error);
   setData(latest);
  }catch(e){say(e instanceof Error?e.message:'Training unavailable. Refresh and retry.')}
  finally{lock(false)}
 }
 useEffect(()=>{void load()},[url]);
 return <section className="panel"><h3>Academy University · v{policy.documentVersion}</h3>
 {data?.completed?<p>Completed for this revision</p>:data&&(data.check||policy.ackRequired)&&<>
 {data.check&&<fieldset><legend>{data.check.question}</legend>{data.check.options.map((x:string,i:number)=><label key={i} className="checkboxlabel"><input type="radio" name="answer" checked={answer===i} onChange={()=>choose(i)}/>{x}</label>)}</fieldset>}
 <label className="checkboxlabel"><input type="checkbox" checked={read} onChange={e=>confirm(e.target.checked)}/>I have read this revision and acknowledge the procedure.</label>
 <button disabled={busy||!read||!!data.check&&answer<0} onClick={()=>load({action:'complete',acknowledged:read,answer})}>Record my response</button></>}
 {data?.manager&&!data.check&&!data.history.length&&<details><summary>Add a knowledge check before the first response</summary>
 <form onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);void load({action:'publish',question:form.get('question'),options:form.getAll('choice'),correct:Number(form.get('correct'))})}}>
 <label>Question<input name="question" required maxLength={500}/></label>
 {[1,2,3].map(i=><label key={i}>Choice {i}<input name="choice" required maxLength={200}/></label>)}
 <label>Correct choice<select name="correct" required defaultValue=""><option value="">Choose</option>{[0,1,2].map(i=><option key={i} value={i}>{i+1}</option>)}</select></label>
 <p>Publishing locks the question for this revision.</p><button disabled={busy}>Publish knowledge check</button></form></details>}
 {data?.manager&&data.history.length>0&&<Responses history={data.history}/>}
 {data?.history.length>0&&<details><summary>Recorded responses ({data.history.length})</summary>{data.history.map((x:any,i:number)=><p key={i} style={{overflowWrap:'anywhere'}}>{x.actor} · {new Date(x.recorded).toLocaleString()} · {x.completed?'Completed':'Retry needed'}</p>)}</details>}
 <p role="status">{message}</p><button disabled={busy} onClick={()=>load()}>Refresh training history</button></section>;
}

function Responses({history}:{history:Attempt[]}){
 const [retry,show]=useState(false);
 const rows=responseSummary(history),remaining=rows.filter(x=>!x.completed);
 const visible=retry?remaining:rows;
 return <section aria-label="Revision gradebook">
 <h4>Revision gradebook</h4>
 <p role="status">{rows.length-remaining.length} of {rows.length} respondents completed · {remaining.length} need follow-up</p>
 <p>Only staff with recorded responses to this revision are counted. Missing responses are excluded.</p>
 <label className="checkboxlabel"><input type="checkbox" checked={retry} onChange={e=>show(e.target.checked)}/>Show only staff needing follow-up</label>
 {!visible.length&&<p>No outstanding retries among respondents.</p>}
 {visible.map(row=><details key={row.employee}>
 <summary style={{overflowWrap:'anywhere'}}>{row.actor} · {row.completed?'Completed':'Review and retry'} · Attempts {row.attempts}</summary>
 {history.filter(r=>r.employee===row.employee).map((r,i)=><p key={i}><time>{r.recorded}</time> · {r.completed===1?'Completed':'Needs review'}</p>)}
 </details>)}
 </section>
}
