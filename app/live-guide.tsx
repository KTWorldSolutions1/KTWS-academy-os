import {useEffect,useState} from 'react';
import {articles,everydayTasks,frequency,findArticles,paths,revisions,type Article} from '../lib/live-guide';
import type {SchoolSection} from '../lib/simple-navigation';

export function Version(){
 const [version,set]=useState('');
 useEffect(()=>{let live=true;fetch('/api/health',{cache:'no-store'}).then(r=>r.json()).then(x=>{if(live&&/^[a-f0-9]{40}$/.test(x.release))set(x.release)}).catch(()=>{});return()=>{live=false}},[]);
 return <details><summary>Guide revisions · {version?'live '+version.slice(0,8):'release unconfirmed'}</summary>
 {version&&<p>Server release {version}</p>}{[...revisions].reverse().map(([when,what])=><p key={when+what}>{when} · {what}</p>)}
 <p>Instructions ship with the application. Reload after deployment if the controls look different.</p></details>
}
function preference(key:string){
 try{const ids=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(ids)?ids.filter(x=>typeof x==='string'):[]}catch{return []}
}
export function LiveGuide({role,scope,nav,current,shell,question,ask,selected,select,go,close}:{
 role:string;scope:string;nav:SchoolSection[];current:string;shell:boolean;question:string;ask:(q:string)=>void;selected:string;select:(id:string)=>void;go:(target:string,id?:string)=>void;close:()=>void
}){
 const list=articles(role,nav,shell),get=(id:string)=>list.find(a=>a.id===id);
 const key='academy-guide-v1:'+scope+':'+role;
 const [marks,bookmark]=useState<string[]>(()=>preference(key+'-saved')),[recent,remember]=useState<string[]>(()=>preference(key+'-recent'));
 const [group,category]=useState(''),[step,move]=useState(-1),[notice,say]=useState(''),[practice,answer]=useState('');
 const target=get(selected),context=get(current);
 const [when,filterWhen]=useState('');
 const matches=findArticles(list,question).filter(a=>(!group||a.group===group)&&(!when||frequency(a.id)===when));
 function save(ids:string[],which:string){
  try{localStorage.setItem(key+which,JSON.stringify(ids))}catch{say('Browser storage is unavailable. Choices will last only in this view.')}
 }
 useEffect(()=>{
  move(-1);say('');
  if(!target)return;
  const ids=[target.id,...recent.filter(x=>x!==target.id)].slice(0,6);
  remember(ids);save(ids,'-recent');
 },[selected]);
 function request(a:Article){ask('');category('');select(a.id)}
 function link(a:Article){return <button type="button" key={a.id} data-procedure={a.id} onClick={()=>request(a)}>{a.title}</button>}
 function links(ids:string[]){return ids.map(get).filter((a):a is Article=>!!a).map(link)}
 function navigate(a:Article){
  if(a.id.startsWith('dept.'))go('enterprise',a.id.slice(5));else go(a.id)
 }
 const relevant=paths.filter(p=>p.roles.includes(role));
 const allPaths=role==='Owner'?paths:relevant;
 const saved=!!target&&marks.includes(target.id);
 const related=target?list.filter(a=>a.id!==target.id&&(a.group===target.group||relevant.some(p=>p.ids.includes(a.id)&&p.ids.includes(target.id)))).slice(0,4):[];
 const task=target&&({'dept.enrollment':'enroll',students:'academic',calendar:'visit','dept.office':'request',tasks:'due',one:'accountability','dept.automation':'draft-rule'} as Record<string,string>)[target.id];
 return <div className="live-guide">
 {target?<article>
 <button type="button" onClick={()=>select('')}>← Guide home</button>
 <h3>{target.title}</h3><p>{target.path}</p><p>{target.summary}</p>
 <p><strong>Access</strong> · {role} at this campus. A visible page can include read-only records. Never use someone else’s sign-in.</p>
 {target.actions.length>0&&<details><summary>Work types</summary><p>{target.actions.join(' · ')}</p></details>}
 {target.id==='one'&&<p>Digital log is for instructors and managers. Only assigned instructors may operate a session. Students use their own Training log.</p>}
 {target.steps.map((instruction,i)=>step===-1||i===step?<section key={i}>
 <strong>{['Before you begin','What to do','Check your work','If you get stuck'][i]}</strong><p>{instruction}</p></section>:null)}
 <div className="guide-controls">
 {step===-1?<button onClick={()=>move(0)}>Walk me through it</button>:<>
 <button onClick={()=>move(step-1)}>Back</button>
 <button onClick={()=>move(step===3?-1:step+1)}>{step===3?'Show all steps':'Next step'}</button></>}
 <button className="guide-open" onClick={()=>navigate(target)}>Open {target.title}</button>
 {shell&&task&&(task==='due'||task==='accountability'&&role==='Instructor'||role==='Owner'||role==='Campus manager'||role==='Regional admin'||(['request','enroll','visit'].includes(task)&&['Admin assistant','Enrollment specialist'].includes(role)))&&
 <button onClick={()=>{close();window.dispatchEvent(new CustomEvent('academy:assist',{detail:task}))}}>Start in Academy One</button>}
 <button aria-pressed={saved} onClick={()=>{const ids=saved?marks.filter(id=>id!==target.id):[target.id,...marks];bookmark(ids);save(ids,'-saved')}}>{saved?'Remove bookmark':'Bookmark'}</button>
 </div>
 {related.length>0&&<><h4>Related procedures</h4><div className="guide-controls">{related.map(link)}</div></>}
 </article>:<>
 {!question&&<>
 <details><summary>On a phone or installed app</summary><p>Tap Navigation (☰) at the upper left. Tap a department to open it or its arrow to show tools. Scroll for more departments. Choose All tools to browse by category. Use Close drawer to return without changing screens.</p><p>Tap the command symbol for Academy One. On record pages, expand Related tools at the bottom for messages, the time clock and practice. Tap the bell for notifications or your initials to check your campus. If a tool is missing, confirm your campus and role with a manager. If the header looks outdated, save your work and reopen the app in Safari to check for a newer version.</p></details>
 <h3>Start here · {role}</h3><p>Open your private invitation within 30 minutes and set a password. Sign in with your username. Check your campus, date and assigned work. For recovery, ask the owner for a new activation link.</p>
 {context&&<button className="guide-open" onClick={()=>request(context)}>What does this page do?</button>}
 {allPaths.map(path=><details key={path.name} open={path===relevant[0]}>
 <summary>{path.name}</summary><p>{path.brief}</p><p>Save and reopen each record to verify the result. Use corrections with a reason or escalate to your manager. Ask Academy One “How do I…” for help. Before leaving, hand off unresolved items and sign out.</p><div className="guide-controls">{links(path.ids)}</div></details>)}
 <details><summary>Bookmarks and recent instructions</summary>
 <h4>Bookmarks</h4><div className="guide-controls">{marks.length?links(marks):'Bookmark any procedure to save it here.'}</div>
 <h4>Recently viewed</h4><div className="guide-controls">{recent.length?links(recent):'Open a procedure to begin.'}</div>
 <button onClick={()=>{remember([]);save([],'-recent')}}>Clear recent instructions</button></details>
 <details><summary>Practice with a fictional record</summary>
 <p>Sam Example has an application and an existing student number. What should you do before starting a new profile?</p>
 <button onClick={()=>answer('Try again. Another profile could split the attendance and tuition history.')}>Create another student</button>
 <button onClick={()=>answer('Correct. Match the number, identity and campus first. No record was changed.')}>Check the existing profile</button><p role="status">{practice}</p></details>
 <details><summary>Frequently asked questions</summary>
 <p><b>Why is a tool missing?</b> Check the active campus and your assigned role. A manager must review access changes.</p>
 <p><b>Did my save work?</b> Reopen the record and check the updated status. After a connection error, check history before retrying.</p>
 <p><b>Can I send or certify from the guide?</b> No. Messages, AI, payments and regulatory connections depend on separate service access. Check actual provider results. PoliSchool imports require review. Do not assume automatic synchronization.</p></details>
 </>}
 <h3 id="guide-directory">Master System Directory</h3>
 <details><summary>What are you trying to do?</summary>
 <div className="guide-controls">{list.filter(a=>everydayTasks[a.id]).map(a=><button type="button" key={a.id} onClick={()=>request(a)}>{everydayTasks[a.id]}</button>)}</div></details>
 <label>Task type<select value={when} onChange={e=>filterWhen(e.target.value)}><option value="">All tasks</option>{['Daily','Occasional','Advanced','Configuration'].map(k=><option key={k}>{k}</option>)}</select></label>
 <label>Department<select value={group} onChange={e=>category(e.target.value)}><option value="">All available procedures</option>{[...new Set(list.map(a=>a.group))].map(g=><option key={g}>{g}</option>)}</select></label>
 <div className="guide-list">{matches.map(a=><button type="button" key={a.id} data-guide-id={a.id} onClick={()=>request(a)}><strong>{a.title}</strong><small>{a.path}</small></button>)}</div>
 {!matches.length&&<p>No matching procedure for this role. Clear the task and department filters or try a shorter search.</p>}
 </>}
 {notice&&<p role="status">{notice}</p>}
 <Version/>
 </div>
}
