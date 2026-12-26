import {useEffect,useRef,useState} from 'react';
import {Command,Mic} from 'lucide-react';
import type {RecordData as R} from '../../lib/training';
import './one-command.css';

type Alert={id:string;label:string;count:number;href:string};
type Result={id:string;prompt:string;action:string;state:string;revision:number;summary:string;href?:string;inputs:Record<string,string>;choices?:{id:string;label:string}[];categories?:string[];staff?:{id:string;label:string}[];day?:string;triggers?:string[];conditions?:string[];alerts?:Alert[]};
const templates:Record<string,string>={'draft-rule':'Draft a review automation',exceptions:'What needs attention?',enroll:'Create an enrollment for ',follow:'Follow up with ',request:'Request documents for ',due:'Show tasks due today',flow:'Open Academy Flow',open:'Open '};
export default function OneCommand({campus,context}:{campus:R;context?:R}){
 const ref=useRef<HTMLDialogElement>(null),entry=useRef<HTMLInputElement>(null);
 const [prompt,type]=useState(''),[task,set]=useState<Result>(),[history,list]=useState<Result[]>([]),[allowed,allow]=useState<any[]>([]),[error,warn]=useState(''),[busy,wait]=useState(false),[wide,expand]=useState(false);
 const [alerts,alertList]=useState<Alert[]>([]);
 const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
 const recording=useRef<any>(null);
 async function send(operation:string,current?:Result){
  if(busy)return;
  wait(true);warn('');
  try{
   const response=await fetch('/api/academy-one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'command',operation,campusId:campus.id,id:current?.id||crypto.randomUUID(),revision:current?.revision,inputs:current?.inputs,prompt:current?.prompt||prompt})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Command unavailable');
   if(operation==='history'){list(result.history);allow(result.allowed);alertList(result.alerts||[])}
   else{if(result.alerts)alertList(result.alerts);set(result);type(result.prompt);list(old=>[result,...old.filter(x=>x.id!==result.id)].slice(0,40))}
  }catch(e){warn(e instanceof Error?e.message:'Check history before retrying.')}
  finally{wait(false)}
 }
 function launch(){
  if(!ref.current?.open){ref.current?.showModal();entry.current?.focus();void send('history')}
 }
 useEffect(()=>{
  function shortcut(event:KeyboardEvent){if(event.altKey&&event.code==='KeyJ'){event.preventDefault();launch()}}
  window.addEventListener('keydown',shortcut);
  return ()=>{window.removeEventListener('keydown',shortcut);recording.current?.abort()};
 },[busy]);
 function dictate(){
  if(!window.confirm('Voice recognition may use a browser service. Use only non-sensitive command words.'))return;
  const rec=new Speech();recording.current=rec;
  rec.onresult=(e:any)=>{type(e.results[0][0].transcript);set(undefined)};
  rec.onerror=()=>warn('Voice input unavailable. Type a command instead.');rec.start();
 }
 function change(key:string,value:string){if(task)set({...task,state:'Draft',inputs:{...task.inputs,[key]:value}})}
 const active=task&&['Draft','Ready','Failed','Running'].includes(task.state);
 return <>
 <button type="button" className="one-launch" aria-label="Academy One commands" title="Academy One · Alt + J" onClick={launch}><Command size={18}/></button>
 <dialog className={'one-palette'+(wide?' wide':'')} ref={ref} onClose={()=>recording.current?.abort()} aria-label="Academy One commands">
 <div className="one-heading"><strong>Academy One · {campus.name}</strong><button onClick={()=>expand(!wide)}>{wide?'Compact':'Expand'}</button><button onClick={()=>ref.current?.close()}>Close</button></div>
 <p>Command templates · Alt + J · Private staff history. Keep sensitive details out of commands.</p>
 <div className="one-tools">{allowed.map(a=><button disabled={busy} key={a.id} onClick={()=>{type(templates[a.id]+(context&&['enroll','follow','request'].includes(a.id)?context.name:''));set(undefined);entry.current?.focus()}}>{a.mode} · {a.label}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();void send('plan')}}><label>Command<input ref={entry} required maxLength={180} placeholder="Open School Calendar" value={prompt} disabled={busy} onChange={e=>{type(e.target.value);set(undefined)}}/></label>
 <button disabled={busy||!prompt.trim()}>Run command</button>{Speech&&<button type="button" aria-label="Dictate command" onClick={dictate}><Mic size={16}/></button>}</form>
 {error&&<p role="alert">{error}</p>}
 {task&&<article><strong>{task.prompt}</strong><p role="status">{task.state} · {task.summary}</p>
 {active&&<fieldset disabled={busy}>
 {!!task.choices?.length&&<label>Confirm record<select value={task.inputs.target||''} onChange={e=>change('target',e.target.value)}><option value="">Select match</option>{task.choices.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>}
 {task.staff&&['follow','request','draft-rule'].includes(task.action)&&<>
 {task.action==='draft-rule'&&(['trigger','condition','priority'] as const).map((key,i)=><label key={key}>{['Flow trigger','Flow condition','Flow priority'][i]}<select value={task.inputs[key]||''} onChange={e=>change(key,e.target.value)}><option value="">Choose</option>{[task.triggers||[],task.conditions||[],['High','Normal']][i].map(item=><option key={item}>{item}</option>)}</select></label>)}
 <label>Responsible employee<select value={task.inputs.employee||''} onChange={e=>change('employee',e.target.value)}><option value="">Choose employee</option>{task.staff.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
 <label>Deadline<input type="date" min={task.day} value={task.inputs.deadline||''} onChange={e=>change('deadline',e.target.value)}/></label>
 {task.action==='request'&&<label>Requested document<select value={task.inputs.category||''} onChange={e=>change('category',e.target.value)}><option value="">Choose document</option>{task.categories?.map(x=><option key={x}>{x}</option>)}</select></label>}</>}
 {task.state==='Ready'?<button onClick={()=>send('execute',task)}>Confirm and save</button>:<button onClick={()=>send('plan',task)}>Review plan</button>}
 <button onClick={()=>send('cancel',task)}>Cancel command</button></fieldset>}
 {task.href&&<a href={task.href}>Open workflow</a>}</article>}
 {!!alerts.length&&<details><summary>Needs attention · {alerts.length} checks</summary>{alerts.map(x=><p key={x.id}><a href={x.href}>{x.label} · {x.count}</a></p>)}</details>}
 <h3>Recent commands</h3><button disabled={busy} onClick={()=>send('history')}>Refresh history</button>
 {history.map(x=><button className="one-history" key={x.id} disabled={busy} onClick={()=>{type(x.prompt);if(['Ready','Draft','Running','Failed'].includes(x.state))void send('plan',x);else set(x)}}>{x.state} · {x.prompt}</button>)}
 </dialog></>
}
