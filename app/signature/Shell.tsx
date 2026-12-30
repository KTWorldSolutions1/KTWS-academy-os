import OneCommand from "./OneCommand";
import {useState,useEffect,useRef,type ReactNode} from 'react';
import {Menu,ClipboardCheck,Search,ChevronDown,ChevronRight,ArrowUpRight,PanelLeftClose,MapPin,RefreshCw,X,Clock3,Truck,Users,BookOpen,CalendarDays,ShieldCheck,Radio,Building2,GraduationCap,SlidersHorizontal,Megaphone,Handshake,Wallet,FileText,UserRound,BriefcaseBusiness,Settings,ClipboardList} from 'lucide-react';
import {secureLogout} from '../../lib/secure-logout';
import {myDay} from '../../lib/nexus';
import {moduleAllowed,startModule} from '../../lib/roles';
import {validCalendarDay} from '../../lib/group-plan';
import {campusOf} from '../../lib/enterprise';
import type {SchoolSection} from '../../lib/simple-navigation';
import type {RecordData as R} from '../../lib/training';
import QuickFind from '../quick-find';
import AcademyHelp from '../academy-help';
import NotificationCenter from '../notification-center';
import {Day,Board,Dossier} from './Surfaces';
import AcademyOne from './AcademyOne';
import Enterprise from './Enterprise';
import {enterpriseSections,enterpriseSectionAllowed} from '../../lib/academy-enterprise';
import {signatureGroups} from '../../lib/signature-navigation';
import logo from './mark.png';
import './signature.css';

type Props={records:R[];employeeId:string;role:string;email:string;navigation:SchoolSection[];jump:(page:string,id?:string,syncLocation?:boolean)=>void;
 view:string;original:ReactNode;refresh:()=>Promise<void>;save:(rows:R[])=>Promise<boolean>;busy:boolean;error:string;
 website:()=>void;campusFilter:string;quick:boolean;setQuick:(v:boolean)=>void;setCampus:(id:string)=>void};
const groupIcons:Record<string,typeof Building2>={enrollment:GraduationCap,catalyst:Users,research:Search,outreach:Handshake,marketing:Megaphone,registrar:FileText,finance:Wallet,office:ClipboardList,hr:UserRound,automation:Radio,'tools-training':ShieldCheck,'tools-school':Settings,'tools-team':BriefcaseBusiness,'tools-home':Radio,'tools-students':Users,'tools-admissions':CalendarDays,'tools-partners':Handshake,'tools-payments':Wallet};
const readPreference=(key:string,fallback:string)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
const writePreference=(key:string,value:string)=>{try{localStorage.setItem(key,value)}catch{}};
export function Dialog({label,close,children}:{label:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog className="sg-sheet" aria-label={label} ref={ref} onCancel={close}>
  <div className="sg-row"><b className="sg-label">{label}</b><button aria-label="Close drawer" onClick={close}><X/></button></div>{children}
 </dialog>
}
export default function Shell(p:Props){
 const instructor=p.role==='Instructor',management=['Owner','Campus manager','Regional admin'].includes(p.role);
 const can=(page:string)=>moduleAllowed(p.role,page);
 const home=instructor?'teach':management?'command':'tool';
 const campuses=p.records.filter(r=>r.kind==='campuses');
 const [url,setUrl]=useState(()=>new URL(location.href)),[drawer,setDrawer]=useState(''),[compact,setCompact]=useState(false);
 const [expandedGroup,setExpandedGroup]=useState<string|undefined>(undefined);
 const [toolQuery,setToolQuery]=useState('');
 useEffect(()=>{if(drawer!=='All tools')setToolQuery('')},[drawer]);
 const [theme,themeChange]=useState(()=>readPreference('signature-theme','system'));
 const [guide,setGuide]=useState(()=>readPreference('signature-guide','0')==='1');
 const [now,setNow]=useState(()=>new Date()),[online,setOnline]=useState(navigator.onLine),[sync,setSync]=useState(false);
 // Legacy workspace selectors are accepted as deep links, never as alternate shells.
 useEffect(()=>{const next=new URL(location.href);if(next.searchParams.has('classic')||next.searchParams.has('signature')){next.searchParams.delete('classic');next.searchParams.delete('signature');history.replaceState(null,'',next);setUrl(next)}},[]);
 const params=url.searchParams;
 const activeCampus=params.get('campus');
 const pinsKey='academy-pins:'+p.email.toLowerCase();
 const [pins,setPins]=useState<string[]>(()=>{
  try{const ids=JSON.parse(localStorage.getItem(pinsKey)||'[]');return Array.isArray(ids)?ids:[]}catch{return []}
 });
 const [recent,setRecent]=useState<string[]>([]);
 const favorites=p.navigation.flatMap(s=>s.pages).filter(q=>pins.includes(q.id));
 function pin(id:string){
  const ids=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id];
  setPins(ids);
  try{localStorage.setItem(pinsKey,JSON.stringify(ids))}catch{}
 }
 const campus=campuses.find(c=>c.id===activeCampus)||campuses.find(c=>c.id===p.records.find(r=>r.id===params.get('record'))?.campusId)||campuses.find(c=>c.id===p.campusFilter)||campuses.find(c=>/greensboro/i.test(c.name))||campuses[0];
 const cid=campus?.id;
 const records=p.records.filter(r=>r.kind==='campuses'?r.id===cid:r.kind==='staff'?r.campusIds?.includes(cid):campusOf(r,p.records)===cid);
 useEffect(()=>{
  const id=drawer||params.get('record');
  if(id&&records.some(r=>r.kind==='students'&&r.id===id))setRecent(prev=>[id,...prev.filter(x=>x!==id)].slice(0,5));
 },[drawer,url]);
 const student=records.find(x=>x.kind==='students'&&x.id===drawer);
 const requested=params.get('surface')||(params.get('view')?'tool':home);
 const legacy=params.get('section')==='recruiting';
 const enterpriseSection=legacy?'enrollment':params.get('section')||'enrollment';
 useEffect(()=>{
  if(!legacy||requested!=='enterprise')return;
  const next=new URL(location.href);
  next.searchParams.set('section','enrollment');next.searchParams.set('tab','prospects');
  history.replaceState(null,'',next);setUrl(next);
 },[legacy,requested,url]);
 const page=requested==='enterprise'&&enterpriseSectionAllowed(p.role,enterpriseSection)||requested==='teach'&&can('courses')||requested==='command'&&management||requested==='board'&&can('dispatch')||requested==='tool'||requested==='one'?requested:home;
 const section=p.navigation.find(s=>s.pages.some(q=>q.id===p.view));
 const groups=signatureGroups(p.navigation,p.role);
 const activeGroup=page==='one'?'tools-training':page==='enterprise'?enterpriseSection:page==='tool'?groups.find(g=>g.pages.some(q=>q.id===p.view))?.id:undefined;
 useEffect(()=>setExpandedGroup(activeGroup),[activeGroup]);
 const title=page==='enterprise'?(enterpriseSection==='research'?'Research findings & reviews':enterpriseSections.find(s=>s.id===enterpriseSection)?.name||'Administration'):page==='one'?'Academy One':page==='command'?'Campus command':page==='teach'?'My instruction':page==='board'?'Training schedule':page==='tool'&&p.view==='yard-rotation'?'Truck command board':page==='tool'&&p.view==='courses'&&params.get('training')==='Daily logs'?'Student daily logs':page==='tool'&&p.view==='courses'&&params.get('training')==='Training Hours'?'Training hours':section?.pages.find(q=>q.id===p.view)?.label||'Workspace';
 function route(target:string,id?:string,nextCampus=page==='tool'?p.campusFilter:cid,day?:string,training?:string){
  if(page==='tool'&&p.view==='courses'&&document.querySelector('[data-unsaved-attendance="true"]')&&!window.confirm('Leave this attendance screen and discard unsaved entries?'))return;
  const next=new URL(location.href);
  for(const key of ['view','record','surface','day','vehicle','section','lead','application','tab','topic','academic','accountability','training'])next.searchParams.delete(key);
  const surface=target==='enterprise'||['teach','board','command','one'].includes(target);
  const scopedCampus=campuses.some(c=>c.id===nextCampus)?nextCampus:surface?cid:nextCampus;
  if(scopedCampus)next.searchParams.set('campus',scopedCampus==='All campuses'?'all':scopedCampus);else next.searchParams.delete('campus');
  if(day)next.searchParams.set('day',day);
  if(target==='courses'&&training)next.searchParams.set('training',training);
  if(target==='enterprise'&&id&&enterpriseSectionAllowed(p.role,id)){next.searchParams.set('surface','enterprise');next.searchParams.set('section',id==='recruiting'?'enrollment':id);if(id==='recruiting')next.searchParams.set('tab','prospects')}
  else if(['teach','board','command','one'].includes(target))next.searchParams.set('surface',target);
  else if(can(target)&&p.navigation.some(s=>s.pages.some(q=>q.id===target))){next.searchParams.set('view',target);if(id)next.searchParams.set('record',id)}
  else return;
  if(next.href!==location.href)history.pushState(null,'',next);if(!surface)p.jump(target,id,false);setUrl(next);setDrawer('');p.setQuick(false);window.scrollTo(0,0);
 }
 useEffect(()=>{
  if(page!=='tool')p.setCampus(cid||'All campuses');
  else if(activeCampus==='all')p.setCampus('All campuses');
  else if(activeCampus==='__legacy__')p.setCampus('__legacy__');
  else if(activeCampus&&campuses.some(c=>c.id===activeCampus))p.setCampus(activeCampus);
  else if(!activeCampus&&cid&&p.campusFilter==='All campuses')p.setCampus(cid);
 },[cid,page,activeCampus,p.campusFilter]);
 useEffect(()=>{
  const back=()=>{const next=new URL(location.href);setUrl(next);setDrawer('');p.setQuick(false);const target=next.searchParams.get('view');if(target&&p.navigation.some(s=>s.pages.some(q=>q.id===target))&&can(target))p.jump(target,next.searchParams.get('record')||undefined,false)};
  const update=()=>setOnline(navigator.onLine);
  const toolNav=()=>{setUrl(new URL(location.href));setDrawer('');p.setQuick(false)};
  const timer=setInterval(()=>setNow(new Date()),15000);
  window.addEventListener('popstate',back);window.addEventListener('academy:navigation',toolNav);window.addEventListener('online',update);window.addEventListener('offline',update);
  document.body.classList.add('sig-on');
  return ()=>{clearInterval(timer);window.removeEventListener('popstate',back);window.removeEventListener('academy:navigation',toolNav);window.removeEventListener('online',update);window.removeEventListener('offline',update);document.body.classList.remove('sig-on')};
 },[cid,p.records]);
 useEffect(()=>{const target=params.get('view');if(target&&can(target)&&p.navigation.some(s=>s.pages.some(q=>q.id===target))&&target!==p.view)p.jump(target,params.get('record')||undefined,false)},[url]);
 const timeZone=/dallas|mansfield/i.test(campus?.name)?'America/Chicago':'America/New_York';
 const date=now.toLocaleDateString('en-CA',{timeZone}),time=now.toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'});
 const staffHome=page==='tool'&&home==='tool'&&p.view===startModule(p.role)&&!!cid;
 const assigned=staffHome?myDay(records,cid!,p.employeeId,p.role,date):[];
 const inbound=p.role==='Enrollment specialist',desk=p.role==='Front desk';
 const shared={records,campus,date,time,now,can,guide,employeeId:p.employeeId,route,open:setDrawer,busy:p.busy,save:p.save,role:p.role};
 const items=[['overview','Campus command','command'],['courses','My instruction','teach'],['yard-rotation','Truck command board','yard-rotation'],['closeout','Daily training review','closeout'],['dispatch','Training schedule','board'],['calendar','School calendar','calendar'],['students','Students','students']].filter(([id])=>can(id)&&(id!=='overview'||management));
 const nav=<><button onClick={()=>setDrawer('All tools')} aria-label="All tools"><SlidersHorizontal size={18}/><span>All tools</span></button>
 <div className="sg-label">Daily work</div>
 {items.filter(([, ,target])=>['command','teach'].includes(target)).map(([id,label,target])=>{const Icon=id==='overview'?Building2:BookOpen;return <button key={id} title={label} aria-label={label} aria-current={page===target?'page':undefined} onClick={()=>route(target)}><Icon size={18}/><span>{label}</span></button>})}
 {can('courses')&&<button onClick={()=>route('courses')} aria-label="Classroom attendance" aria-current={page==='tool'&&p.view==='courses'&&!params.get('training')?'page':undefined}><ClipboardCheck size={18}/><span>Classroom attendance</span></button>}
 {items.filter(([, ,target])=>!['command','teach'].includes(target)).map(([id,label,target])=>{
 const Icon=({dispatch:CalendarDays,calendar:CalendarDays,students:Users,'yard-rotation':Truck,closeout:ShieldCheck} as any)[id];
 return <button key={id} title={label} aria-label={label} aria-current={(page===target||page==='tool'&&p.view===target)?'page':undefined} onClick={()=>route(target)}><Icon size={18}/><span>{label}</span></button>})}
 {can('courses')&&<div className="sg-training-shortcuts"><button onClick={()=>route('courses',undefined,undefined,undefined,'Daily logs')} aria-label="Student daily logs" aria-current={page==='tool'&&p.view==='courses'&&params.get('training')==='Daily logs'?'page':undefined}><FileText size={18}/><span>Student daily logs</span></button><button onClick={()=>route('courses',undefined,undefined,undefined,'Training Hours')} aria-label="Training hours" aria-current={page==='tool'&&p.view==='courses'&&params.get('training')==='Training Hours'?'page':undefined}><Clock3 size={18}/><span>Training hours</span></button></div>}
 {groups.map((g,i)=>{
  const Icon=groupIcons[g.id]||Building2,open=expandedGroup===g.id,active=activeGroup===g.id;
  const openParent=()=>{if(g.enterprise){setExpandedGroup(g.id);g.landing?route(g.landing):route('enterprise',g.id)}else {if(compact)setCompact(false);setExpandedGroup(open?undefined:g.id)}};
  return <div key={g.id} className={g.enterprise?'ent-department sg-nav-group':'sg-nav-group'}>
   {(i===0||groups[i-1].category!==g.category)&&<div className="sg-label">{g.category}</div>}
   <div className="sg-nav-group-row">
    <button className="sg-nav-parent" title={g.name} aria-label={g.name} data-active-group={active?'true':undefined} aria-current={g.enterprise&&((page==='enterprise'&&enterpriseSection===g.id&&!g.landing)||(page==='tool'&&p.view===g.landing))?'page':undefined} aria-expanded={!g.enterprise?open:undefined} onClick={openParent}><Icon size={17}/><span>{g.name}</span>{!g.enterprise&&<ChevronRight size={14} className={open?'sg-open-chevron':''}/>}</button>
    {g.enterprise&&<button className="sg-nav-expand" aria-label={(open?'Collapse ':'Expand ')+g.name+' tools'} aria-expanded={open} onClick={()=>{if(compact)setCompact(false);setExpandedGroup(open?undefined:g.id)}}><ChevronRight size={14} className={open?'sg-open-chevron':''}/></button>}
   </div>
   {open&&<div className="sg-nav-children">
    {g.enterprise&&g.landing&&<button className="ent-working" aria-label={'Open '+(({research:'Research findings & reviews',finance:'Finance review requests',hr:'HR requests & reviews',outreach:'Partner follow-ups',automation:'Management review proposals'} as Record<string,string>)[g.id]||g.name+' work queue')} aria-current={page==='enterprise'&&enterpriseSection===g.id?'page':undefined} onClick={()=>route('enterprise',g.id)}>{({research:'Research findings & reviews',finance:'Finance review requests',hr:'HR requests & reviews',outreach:'Partner follow-ups',automation:'Management review proposals'} as Record<string,string>)[g.id]||'Department work queue'}</button>}
    {g.id==='tools-training'&&<button aria-label="Digital Log &amp; review" aria-current={page==='one'?'page':undefined} onClick={()=>route('one')}>Digital Log &amp; review</button>}{g.pages.filter(q=>q.id!==g.landing).map(q=><button className="ent-working" aria-label={'Open '+q.label} aria-current={page==='tool'&&p.view===q.id?'page':undefined} key={q.id} title={q.help} onClick={()=>route(q.id)}>{q.label}</button>)}
   </div>}
  </div>
 })}
 </>;
 const changeTheme=(v:string)=>{themeChange(v);writePreference('signature-theme',v)};
 const menu=<><label>Campus<select value={cid||''} onChange={e=>route(page==='tool'?p.view:page,page==='enterprise'?enterpriseSection:undefined,e.target.value,undefined,params.get('training')||undefined)}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>Appearance<select aria-label="Appearance" value={theme} onChange={e=>changeTheme(e.target.value)}><option value="system">Use system</option><option value="light">Signature Light</option><option value="dark">Signature Dark</option><option value="outdoor">Outdoor High Visibility</option></select></label>
 <label>Navigation<select value={guide?'1':'0'} onChange={e=>{setGuide(e.target.value==='1');writePreference('signature-guide',e.target.value)}}><option value="0">Standard Mode</option><option value="1">Guided Mode</option></select></label></>;
 return <div className={'sg sg-shell'+(compact?' narrow':'')} data-theme={theme}>
 <aside className="sg-side"><button className="sg-logo" aria-label="Home" onClick={()=>route(home==='tool'?startModule(p.role):home,undefined,cid)}><img src={compact?'/favicon.svg':logo} alt="Lone Star Truck Driving Academy"/></button>
 <nav>{nav}</nav><div className="sg-foot"><button onClick={()=>setCompact(!compact)} aria-label={compact?'Expand sidebar':'Collapse sidebar'}><PanelLeftClose size={18}/><span>{compact?'Expand':'Collapse'}</span></button><small>LOCAL &nbsp; / &nbsp; ACADEMY OS 3.0</small></div></aside>
 <div className="sg-body"><header className="sg-bar">
 <button className="sg-mobile" aria-label="Navigation" aria-haspopup="dialog" aria-expanded={drawer==='Navigation'} onClick={()=>setDrawer('Navigation')}><Menu/></button>
 <img className="sg-mobile-logo" src={logo} alt="Lone Star Truck Driving Academy"/><button className="sg-crumb" onClick={()=>setDrawer('All tools')}>Academy OS <ChevronRight size={15}/><b>{title}</b><ChevronDown size={14}/></button>
 <button aria-label="Find anything ⌘ K · Command search" className="sg-search" onClick={()=>p.setQuick(true)}><Search size={17}/><span>Find anything</span><kbd>⌘ K</kbd></button>
 <button className="sg-location" onClick={()=>setDrawer('Profile')}><MapPin size={16}/>{page==='tool'?campuses.find(c=>c.id===p.campusFilter)?.name||(p.campusFilter==='__legacy__'?'Unassigned campus':'All campuses'):campus?.name||'Campus'}<ChevronDown size={14}/></button>
 {campus&&<button className="mobile-command" aria-label="Academy One commands" onClick={()=>window.dispatchEvent(new CustomEvent('academy:prompt',{detail:''}))}>⌘</button>}
 <button className="sg-refresh-tool" title="Refresh saved records" aria-label="Refresh saved records" disabled={sync||p.busy} onClick={async()=>{setSync(true);try{await p.refresh()}finally{setSync(false)}}}><RefreshCw size={17}/></button><div className="sg-notify"><NotificationCenter/></div>
 <button className="sg-profile" aria-label={p.email.slice(0,2).toUpperCase()+' · Profile and appearance'} onClick={()=>setDrawer('Profile')}>{p.email.slice(0,2).toUpperCase()}</button></header>
 {(requested!==page||requested==='tool'&&params.get('view')&&!p.navigation.some(s=>s.pages.some(q=>q.id===params.get('view'))))&&<p role="alert">This destination is unavailable for your role. Open the Live User Guide for available tasks or contact your manager.</p>}
 {p.error&&<p className="error" role="alert">{p.error}</p>}
 {page==='tool'?<div className="sg-tool">
 {staffHome&&<section className="sg-staff-start" aria-label="My work today"><details open={!inbound&&!desk}><summary>Today’s work · {assigned.length} due</summary>
 <div><strong>{inbound?'Admissions':desk?'Front desk':'Administration'} · {campus?.name}</strong>
 <p>{inbound?'Check due follow-ups before starting another application.':desk?'Check appointments, record arrivals and notify the host.':'Check correspondence, missing documents and open requests.'}</p></div>
 <div className="sg-actions">
 <button onClick={()=>route('enterprise',inbound?'enrollment':'office',cid)}>{inbound?'Admissions & Enrollment':'Front Office'}</button>
 {inbound&&<button onClick={()=>route('calendar',undefined,cid)}>Appointments</button>}
 {!inbound&&can('document-center')&&<button onClick={()=>route('document-center',undefined,cid)}>Student files</button>}
 {desk&&<button onClick={()=>route('leads',undefined,cid)}>Walk-in inquiry</button>}
 {can('tasks')&&<button onClick={()=>route('tasks',undefined,cid)}>All tasks</button>}
 </div>
 {assigned.length>0&&<details><summary>Assigned work due · {assigned.length}</summary>
 <div className="sg-actions">{assigned.map(x=><button key={x.id} onClick={()=>route(x.page,x.key,cid)}>{x.day||'Undated'} · {x.title}</button>)}</div></details>}
 </details></section>}
 {p.original}</div>:<main className="sg-main">
 <div className="sg-strip"><span>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone})}</span>
 <button disabled={sync||p.busy} onClick={async()=>{setSync(true);try{await p.refresh()}finally{setSync(false)}}}><RefreshCw size={14}/>{sync?'Refreshing':online?'Refresh':'Offline'} · {time} {timeZone.endsWith('Chicago')?'CT':'ET'}</button></div>
 {can('student-payments')&&(page==='command'||(page==='enterprise'&&['finance','enrollment','recruiting','admissions'].includes(enterpriseSection)))&&<button className="sg-primary" onClick={()=>route('student-payments',undefined,cid)}>Invoices &amp; receipts</button>}
 {(favorites.length>0||recent.length>0)&&<div className="sg-actions">
 {favorites.map(q=><button key={q.id} onClick={()=>route(q.id)}>★ {q.label}</button>)}
 {can('students')&&recent.map(id=>{
  const s=records.find(r=>r.kind==='students'&&r.id===id);
  return s&&<button key={id} onClick={()=>setDrawer(id)}>Recent · {s.name}</button>
 })}
 </div>}
 {page==='enterprise'&&campus?<Enterprise account={p.email} key={JSON.stringify([p.email,p.role,cid,enterpriseSection])} {...shared} section={enterpriseSection} topic={params.get('topic')||''} onTopic={topic=>{
 const next=new URL(location.href);
 if(topic)next.searchParams.set('topic',topic);else next.searchParams.delete('topic');
 if(next.href!==location.href){history.pushState(null,'',next);setUrl(next)}
 }} allRecords={p.records} prospects={legacy||params.get('tab')==='prospects'} initialLead={params.get('lead')||undefined} initialEnrollment={params.get('application')||undefined}/>:page==='one'?<AcademyOne key={cid} {...shared} allRecords={p.records} refresh={p.refresh} initialVehicle={params.get('vehicle')||undefined}/>:page==='board'?<Board {...shared} initialDay={validCalendarDay(params.get('day'))?params.get('day')!:undefined}/>:<Day {...shared} teaching={page==='teach'}/>}

 {p.quick&&<QuickFind records={records} navigation={p.navigation} onClose={()=>p.setQuick(false)} onNavigate={(v,id)=>{p.setQuick(false);if(v==='students'&&id)setDrawer(id);else route(v,id)}}/>}
 </main>}
 </div>
 {campus&&<OneCommand key={cid+p.email+p.role} campus={campus} context={student||records.find(x=>x.id===params.get("record"))}/>}
 <div className={instructor?'sg-dock teaching':'sg-dock'}>
 {instructor&&<><button onClick={()=>route('teach')}>Today</button><button onClick={()=>route('students')}>Students</button><button onClick={()=>route('yard-rotation')}>Training</button></>}
 {can('courses')&&<button onClick={()=>route('courses')}><ClipboardCheck size={19}/>Attendance</button>}
 {instructor?<button onClick={()=>route('closeout')}>Closeout</button>:can('dispatch')&&<button onClick={()=>route('board')}><CalendarDays size={19}/>Board</button>}
 <AcademyHelp key={cid+p.role+p.email} role={p.role} scope={cid+'|'+p.email} shell current={page==='enterprise'?'dept.'+enterpriseSection:page==='tool'?p.view:page} records={records} navigation={p.navigation} onNavigate={route} demo={false}/>
 </div>
 {drawer&&<Dialog key={drawer} close={()=>setDrawer('')} label={student?'Student dossier':drawer}>
 {student?<Dossier {...shared} student={student}/>:drawer==='Profile'?<><h2>{p.role}</h2><p>{p.email}</p>{menu}
 <button className="sg-link" onClick={()=>route('timeclock')}>My time clock <Clock3 size={16}/></button>
 <div className="sg-actions">{p.role==='Owner'&&<button onClick={p.website}>View website preview</button>}<a href="/account">Change password</a>
 {['Owner','Campus manager','Regional admin','Admin assistant'].includes(p.role)&&<><a href="/employee-onboarding">Employee onboarding</a><a href="/onboarding-demo">Employee onboarding demo</a></>}<button onClick={()=>secureLogout()}>Sign out</button></div><small>Academy OS 3.0 · {location.hostname==='academy.ktworldsolutions.com'?'Signature Edition':'Local Signature preview'}</small></>:drawer==='Navigation'?<><nav>{nav}</nav>{menu}</>:<><label>Search all tools<input type="search" autoFocus value={toolQuery} onChange={e=>setToolQuery(e.target.value)} placeholder="Name or what you want to do"/></label>
 {can('courses')&&(!toolQuery||'training hours reconciliation student daily logs'.includes(toolQuery.toLowerCase()))&&<div className="sg-actions"><button onClick={()=>route('courses',undefined,undefined,undefined,'Daily logs')}>Student daily logs</button><button onClick={()=>route('courses',undefined,undefined,undefined,'Training Hours')}>Training hours &amp; reconciliation</button></div>}
 {(!toolQuery||'digital log academy one'.includes(toolQuery.toLowerCase()))&&<button onClick={()=>route('one')}>Digital Log &amp; Academy One</button>}
 {p.navigation.map(s=>({...s,pages:s.pages.filter(q=>[q.label,q.help,s.label].join(' ').toLowerCase().includes(toolQuery.trim().toLowerCase()))})).filter(s=>s.pages.length).map(s=><details key={s.id} open={toolQuery.trim()?true:undefined}><summary>{s.label}</summary>{s.pages.map(q=><div className="sg-row" key={q.id}><button onClick={()=>route(q.id)}>{q.label}<ArrowUpRight size={16}/></button><button aria-label={'Favorite '+q.label} aria-pressed={pins.includes(q.id)} onClick={()=>pin(q.id)}>{pins.includes(q.id)?'★':'☆'}</button></div>)}</details>)}
 {toolQuery.trim()&&<section className="sg-actions">{enterpriseSections.filter(s=>enterpriseSectionAllowed(p.role,s.id)&&s.name.toLowerCase().includes(toolQuery.trim().toLowerCase())).map(s=><button key={s.id} onClick={()=>route('enterprise',s.id)}>{s.name}</button>)}</section>}</>}
 </Dialog>}
 </div>
}




