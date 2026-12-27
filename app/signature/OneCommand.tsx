import {useEffect,useRef,useState} from 'react';
import {helpIntent} from "../../lib/live-guide";
import {Command,Mic} from 'lucide-react';
import type {RecordData as R} from '../../lib/training';
import './one-command.css';

type Alert={id:string;label:string;count:number;href:string};
type Result={timeline?:{state:string;at:string;revision:number}[];id:string;prompt:string;action:string;state:string;revision:number;summary:string;href?:string;inputs:Record<string,string>;choices?:{id:string;label:string}[];categories?:string[];staff?:{id:string;label:string}[];day?:string;triggers?:string[];conditions?:string[];alerts?:Alert[]};
const templates:Record<string,string>={academic:'Review graduation for ','draft-rule':'Draft a review automation',approval:'Request approval for ',wheel:"Student name's driving time this week",disputes:'Show students with disputed training records',accountability:'Identify missing instructor verifications',performance:'Show campus performance',exceptions:'What needs attention?',visit:'Schedule a visit for ',sequence:'Plan a recruitment sequence for ',enroll:'Create an enrollment for ',follow:'Follow up with ',request:'Request documents for ',due:'Show tasks due today',flow:'Open Academy Flow',open:'Open '};
export default function OneCommand({campus,context}:{campus:R;context?:R}){
 const ref=useRef<HTMLDialogElement>(null),entry=useRef<HTMLInputElement>(null);
 const [prompt,type]=useState(''),[task,set]=useState<Result>(),[history,list]=useState<Result[]>([]),[allowed,allow]=useState<any[]>([]),[error,warn]=useState(''),[busy,wait]=useState(false),[wide,expand]=useState(false);
 const [alerts,alertList]=useState<Alert[]>([]);
 const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
 const recording=useRef<any>(null);
 async function send(operation:string,current?:Result,request=prompt){
  if(busy)return;
  if(operation==='plan'&&!current&&helpIntent(request,'')){
   ref.current?.close();window.dispatchEvent(new CustomEvent('academy:guide',{detail:request}));return;
  }
  wait(true);warn('');
  try{
   const response=await fetch('/api/academy-one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'command',operation,campusId:campus.id,id:current?.id||crypto.randomUUID(),revision:current?.revision,inputs:current?.inputs,prompt:current?.prompt||request})});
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
  function assist(e:Event){
   const key=(e as CustomEvent).detail;
   if(!Object.hasOwn(templates,key))return;
   type(templates[key]);set(undefined);warn('');launch();
  }
  function ask(event:Event){
   const request=(event as CustomEvent).detail;
   if(typeof request!=='string'||request.length>180||ref.current?.open)return;
   if(!request){launch();return}
   type(request);set(undefined);warn('');
   if(!helpIntent(request,''))ref.current?.showModal();
   void send('plan',undefined,request);
  }
  window.addEventListener('academy:prompt',ask);
  window.addEventListener('academy:assist',assist);
  window.addEventListener('keydown',shortcut);
  return ()=>{window.removeEventListener('academy:prompt',ask);window.removeEventListener('academy:assist',assist);window.removeEventListener('keydown',shortcut);recording.current?.abort()};
 },[busy]);
 function dictate(){
  if(!window.confirm('Voice recognition may use a browser service. Use only non-sensitive command words.'))return;
  const rec=new Speech();recording.current=rec;
  rec.onresult=(e:any)=>{type(e.results[0][0].transcript);set(undefined)};
  rec.onerror=()=>warn('Voice input unavailable. Type a command instead.');rec.start();
 }
 function change(key:string,value:string){if(task)set({...task,state:'Draft',inputs:{...task.inputs,[key]:value}})}
 const [search,filter]=useState('');
 const suggestions=allowed.filter(x=>[x.label,templates[x.id]].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 function chooseAction(a:any){
  const name=context?.name||'';
  type(a.id==='wheel'&&name?name+"'s driving time this week":templates[a.id]+(['academic','enroll','follow','approval','request','visit','sequence'].includes(a.id)?name:''));
  set(undefined);warn('');entry.current?.focus();
 }
 const active=task&&['Draft','Ready','Failed','Running'].includes(task.state);
 return <>
 <button type="button" className="one-launch" aria-label="Academy One commands" title="Academy One · Alt + J" onClick={launch}><Command size={18}/></button>
 <dialog className={'one-palette'+(wide?' wide':'')} ref={ref} onClose={()=>recording.current?.abort()} aria-label="Academy One commands">
 <div className="one-heading"><strong>Academy One · {campus.name}</strong><button onClick={()=>expand(!wide)}>{wide?'Compact':'Expand'}</button><button onClick={()=>ref.current?.close()}>Close</button></div>
 <p>Ask for help or choose a supported task. This assistant uses school records and guided actions. Open-ended AI chat is unavailable.</p>
 <div className="one-tools">{['due','exceptions',context?.kind==='students'?'academic':'enroll','follow','request'].map(id=>allowed.find(x=>x.id===id)).filter(Boolean).slice(0,3).map(a=><button disabled={busy} key={a.id} onClick={()=>chooseAction(a)}>{a.label}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();void send('plan')}}><label>Command<input ref={entry} required maxLength={180} placeholder="Open School Calendar" value={prompt} disabled={busy} onChange={e=>{type(e.target.value);set(undefined)}}/></label>
 <button disabled={busy||!prompt.trim()}>Run command</button>{Speech&&<button type="button" aria-label="Dictate command" onClick={dictate}><Mic size={16}/></button>}</form>
 {error&&<p role="alert">{error}</p>}
 {task&&<article><strong>{task.prompt}</strong><p role="status">{task.state} · {task.summary}</p><small>{task.state==='Draft'?'Complete the requested details below.':task.state==='Ready'?'Review before saving.':task.state==='Guided'?'Open the linked workflow to continue.':null}</small>
 {active&&<fieldset disabled={busy}>
 {!!task.choices?.length&&<label>Confirm record<select value={task.inputs.target||''} onChange={e=>change('target',e.target.value)}><option value="">Select match</option>{task.choices.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>}
 {task.staff&&['follow','approval','request','draft-rule','visit','sequence'].includes(task.action)&&<>
 {task.action==='draft-rule'&&(['trigger','condition','priority'] as const).map((key,i)=><label key={key}>{['Flow trigger','Flow condition','Flow priority'][i]}<select value={task.inputs[key]||''} onChange={e=>change(key,e.target.value)}><option value="">Choose</option>{[task.triggers||[],task.conditions||[],['High','Normal']][i].map(item=><option key={item}>{item}</option>)}</select></label>)}
 <label>Responsible employee<select value={task.inputs.employee||''} onChange={e=>change('employee',e.target.value)}><option value="">Choose employee</option>{task.staff.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
 <label>{task.action==='visit'?'Visit date':task.action==='sequence'||task.action==='draft-rule'?'Start date':'Deadline'}<input type="date" min={task.day} value={task.inputs.deadline||''} onChange={e=>change('deadline',e.target.value)}/></label>
 {task.action==='visit'&&<>
 <label>Visit start<input type="time" value={task.inputs.start||''} onChange={e=>change('start',e.target.value)}/></label>
 <label>Visit end<input type="time" value={task.inputs.end||''} onChange={e=>change('end',e.target.value)}/></label>
 <label>Room<input maxLength={100} value={task.inputs.room||''} onChange={e=>change('room',e.target.value)}/></label></>}
 {task.action==='sequence'&&<>
 <label>Review steps<input maxLength={120} value={task.inputs.steps||''} onChange={e=>change('steps',e.target.value)}/></label>
 <button onClick={()=>change('steps','0 Call review, 2 Email draft, 7 Application review')}>Use three-step schedule</button>
 <p>Enter two to five comma-separated steps. Use increasing day offsets from the start date, beginning at 0, through day 90. Choose Call review, Email draft, SMS draft, Application review or Funding review. These are internal tasks only.</p></>}
 {task.action==='approval'&&<><label>Approval type<select value={task.inputs.category||''} onChange={e=>change('category',e.target.value)}><option value="">Choose request</option>{task.categories?.map(x=><option key={x}>{x}</option>)}</select></label><label>Reason for review<input maxLength={120} value={task.inputs.reason||''} onChange={e=>change('reason',e.target.value)}/></label><p>Use a short administrative reason. Leave sensitive details in the protected record. A separate manager reviews this request.</p></>}
 {task.action==='request'&&<label>Requested document<select value={task.inputs.category||''} onChange={e=>change('category',e.target.value)}><option value="">Choose document</option>{task.categories?.map(x=><option key={x}>{x}</option>)}</select></label>}</>}
 {task.state==='Ready'?<button onClick={()=>send('execute',task)}>Confirm and save</button>:<button onClick={()=>send('plan',task)}>Review plan</button>}
 <button onClick={()=>send('cancel',task)}>Cancel command</button></fieldset>}
 {!!task.timeline?.length&&<details><summary>Execution history · {task.timeline.length}</summary><ol>{task.timeline.map(event=><li key={event.revision}>{new Date(event.at).toLocaleString()} · {event.state}</li>)}</ol></details>}
 {task.href&&<a href={task.href}>Open workflow</a>}</article>}
 {!!alerts.length&&<details><summary>Needs attention · {alerts.length} checks</summary>{alerts.map(x=><p key={x.id}><a href={x.href}>{x.label} · {x.count}</a></p>)}</details>}
 <button type="button" onClick={()=>{ref.current?.close();window.dispatchEvent(new CustomEvent('academy:guide',{detail:'What does this page do?'}))}}>Help for this page</button>
 <details><summary>Find a task or get help</summary>
 <label>Search available tasks<input type="search" value={search} onChange={e=>filter(e.target.value)} placeholder="Try graduation or appointments"/></label>
 {suggestions.length===0&&<p>No available task matches. Try a shorter word.</p>}
 {suggestions.map(a=><section key={a.id}><button disabled={busy} onClick={()=>chooseAction(a)}>{a.label}</button> {a.id==='academic'?'Enter a student number or name to review evidence.':a.inputs.length?'You will need '+a.inputs.join(', ')+'.':'Choose this task and run it.'}<p>{a.approval}</p></section>)}
 </details>
 <h3>Recent commands</h3><button disabled={busy} onClick={()=>send('history')}>Refresh history</button>
 {history.map(x=><button className="one-history" key={x.id} disabled={busy} onClick={()=>{type(x.prompt);if(['Ready','Draft','Running','Failed'].includes(x.state))void send('plan',x);else set(x)}}>{x.state} · {x.prompt}</button>)}
 </dialog></>
}
