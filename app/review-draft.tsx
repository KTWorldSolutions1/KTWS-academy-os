import {useEffect,useRef,useState} from 'react';
import {draftId,protectDraft,readDraft} from '../lib/review-draft';

export default function ReviewDraft({scope,note,change}:{scope:string;note:string;change:(text:string)=>void}){
 const [pass,password]=useState(''),[message,say]=useState(''),[busy,lock]=useState(false);
 const active=useRef(false),speech=useRef<any>(null);
 useEffect(()=>{
  active.current=true;
  try{
   for(const k of Object.keys(localStorage).filter(x=>x.startsWith('academy-review-'))){
    if(JSON.parse(localStorage.getItem(k)||'{}').expires<Date.now())localStorage.removeItem(k);
   }
  }catch{}
  return ()=>{active.current=false;speech.current?.abort()};
 },[]);
 async function run(action:string){
  lock(true);
  try{
   const id=await draftId(scope);
   if(action==='discard'){localStorage.removeItem(id);say('Local draft removed.');return}
   if(action==='save'){
    const encrypted=await protectDraft(scope,note,pass);
    if(!active.current)return;
    localStorage.setItem(id,encrypted);say('Encrypted draft stored for 24 hours. Restore it on this device and submit through normal review when online.');
   }else{
    const draft=await readDraft(scope,localStorage.getItem(id)||'',pass);
    if(!active.current)return;
    change(draft);say('Restored for review. No hours recorded.');
   }
  }catch{say('Draft unavailable. Check device storage, expiry and passphrase.')}
  finally{password('');lock(false)}
 }
 const Recognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
 const supported=Recognition&&'processLocally' in Recognition.prototype;
 function dictate(){
  try{
   const engine=new Recognition();speech.current=engine;engine.processLocally=true;engine.lang='en-US';
   engine.onresult=(e:any)=>{
    if(!active.current)return;
    const next=(note+' '+e.results[0][0].transcript).trim();
    if(next.length>500)return say('Dictation exceeds the note limit. Shorten the note and retry.');
    change(next);say('Check the transcription before submitting.');
   };
   engine.onerror=()=>say('Local dictation unavailable. Check the installed speech language and microphone access.');
   engine.onend=()=>lock(false);
   engine.start();lock(true);say('Listening on this device…');
  }catch{lock(false);say('Local dictation unavailable. Type the review note.')}
 }
 return <details><summary>Dictation and encrypted draft</summary>
 {supported?<button disabled={busy} onClick={dictate}>Dictate locally</button>:<p>On-device dictation unavailable in this browser. Type your notes above.</p>}
 <p>On a trusted device only. Your passphrase is never stored. A draft contains only the review note and expires in 24 hours. Discard it before closing a completed review.</p>
 <label>Draft passphrase (14+ characters)<input type="password" autoComplete="new-password" value={pass} onChange={e=>password(e.target.value)}/></label>
 <button disabled={busy||pass.length<14||!note.trim()} onClick={()=>run('save')}>Save encrypted draft</button>
 <button disabled={busy||pass.length<14||!!note} onClick={()=>run('restore')}>Restore into empty note</button>
 <button disabled={busy} onClick={()=>run('discard')}>Discard draft</button><p role="status">{message}</p></details>;
}
