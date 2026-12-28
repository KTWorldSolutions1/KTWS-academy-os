import ResourceLinks from "./resource-links";
import {useEffect,useRef,useState} from 'react';
import {LiveGuide} from './live-guide';
import {articles,findArticles,helpIntent} from '../lib/live-guide';
import {MessageCircle,X} from 'lucide-react';
import type {SchoolSection} from '../lib/simple-navigation';
import type {RecordData} from '../lib/training';
import {helpMatches,studentHelpSummary} from '../lib/academy-help';
import './academy-help.css';

export default function AcademyHelp({records,navigation,onNavigate,demo,role,scope,current,shell=false}:{role:string;scope:string;current:string;shell?:boolean;records:RecordData[];navigation:SchoolSection[];onNavigate:(page:string,id?:string)=>void;demo:boolean}){
 const [selected,select]=useState('');
 const [open,setOpen]=useState(()=>!demo&&['directory','resources','guide'].includes(new URLSearchParams(globalThis.location?.search).get('guide')||'')),[question,setQuestion]=useState(''),[answer,setAnswer]=useState(''),[busy,setBusy]=useState(false),[consent,setConsent]=useState(false),[campus,setCampus]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),generation=useRef(0);
 useEffect(()=>{if(open)dialog.current?.showModal();else if(dialog.current?.open)dialog.current.close();},[open]);
 useEffect(()=>{generation.current++;setAnswer('');setConsent(false);},[question,campus,demo]);
 useEffect(()=>{
  function guide(e:Event){
   const q=String((e as CustomEvent).detail||'').slice(0,180);
   const id=helpIntent(q,current);
   const options=articles(role,navigation,shell);
   const target=options.find(x=>x.id===id)||(id==='search'?findArticles(options,q)[0]:undefined);
   select(target?.id||'');setQuestion(target?'':id==='start'?'':q);setOpen(true);
  }
  window.addEventListener('academy:guide',guide);
  return ()=>window.removeEventListener('academy:guide',guide);
 },[current,navigation,role,shell]);
 useEffect(()=>{if(open&&dialog.current){
  dialog.current.scrollTop=0;
  if(!selected&&new URLSearchParams(globalThis.location?.search).get('guide')==='directory')dialog.current.querySelector('#guide-directory')?.scrollIntoView({block:'center'});
 }},[selected,open]);
 const found=helpMatches(question,navigation,records),campuses=records.filter(r=>r.kind==='campuses'&&r.status!=='Inactive');
 function close(){setOpen(false);trigger.current?.focus();}
 function navigate(page:string,id?:string){onNavigate(page,id);close();}
 async function askAI(){
  const requestGeneration=++generation.current;setBusy(true);setAnswer('');
  try{const response=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({campusId:campus||campuses[0]?.id,scenario:'App guidance',organization:'Academy OS',context:question,outputType:'Action plan',confirmNoPrivateData:consent})});const result=await response.json();if(generation.current===requestGeneration)setAnswer(response.ok?result.draft:result.error||'AI is unavailable. You can still use the page and student shortcuts.');}
  catch{if(generation.current===requestGeneration)setAnswer('AI could not connect. Page and student shortcuts still work.');}finally{setBusy(false);}
 }
 async function signOut(){setBusy(true);try{const response=await fetch('/api/auth/logout',{method:'POST'});if(!response.ok)throw Error();location.assign('/login');}catch{setAnswer('Sign-out failed. Try the Sign out button in the account bar.');setBusy(false);}}
 return <><button ref={trigger} className="academy-help-launch" type="button" onClick={()=>setOpen(true)}><MessageCircle size={18}/>Live User Guide</button><dialog ref={dialog} className="academy-help-dialog" aria-labelledby="academy-help-title" onCancel={()=>setOpen(false)} onClose={()=>setOpen(false)}>
 <header><h2 id="academy-help-title">Live User Guide</h2><button type="button" aria-label="Close Academy help" onClick={close}><X/></button></header>

 {!demo&&!selected&&<ResourceLinks role={role}/>}
 <label>What do you need?<textarea autoFocus maxLength={1500} value={question} onChange={e=>{select('');setQuestion(e.target.value)}} placeholder="Where do I take attendance? How do I sign out?"/></label>
 {open&&<LiveGuide {...{role,scope,nav:navigation,current,shell,question,ask:setQuestion,selected,select,go:navigate,close}}/>}
 <div className="academy-help-examples">{['Take attendance','Find a student','Sign out'].map(q=><button type="button" key={q} onClick={()=>{select('');setQuestion(q)}}>{q}</button>)}</div>
 {found.signOut&&<section><p>Sign out is in the account bar at the top of the workspace. You can also use this button.</p><button type="button" disabled={busy||demo} onClick={signOut}>Sign out now</button>{demo&&<p>Return to your saved workspace to sign out.</p>}</section>}
 {!selected&&found.students.map(s=><section key={s.id}><h3>{s.name}</h3><p>{studentHelpSummary(s)}</p><button type="button" onClick={()=>navigate('students',s.id)}>Open {s.name}</button></section>)}
 <details><summary>Optional AI writing help</summary><p>Only the question you type and the authorized page guide are sent to OpenAI. Student lookup above stays inside this workspace. Do not include private student, medical, financial or personnel information. AI provides guidance and cannot change records.</p>
 <label>Campus<select value={campus||campuses[0]?.id||''} onChange={e=>setCampus(e.target.value)}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label className="checkboxlabel"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I approve sending this question to OpenAI and confirm it contains no private information.</label>
 <button type="button" disabled={busy||demo||!consent||!question.trim()||!campuses.length||!!found.students.length} onClick={askAI}>{busy?'Asking…':'Ask AI'}</button>{found.students.length>0&&<p>Use the local student result above. Remove the student name or ID to ask a general question.</p>}{demo&&<p>AI is disabled in sample mode.</p>}</details>
 <div role="status" className="academy-help-answer">{answer}</div><small>Only your authorized pages and currently loaded campus records appear. Review AI guidance before acting.</small>
 </dialog></>;
}
