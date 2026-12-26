import {useState,useEffect,useRef,type ReactNode} from 'react';
import {Menu,ClipboardCheck,Search,ChevronDown,ChevronRight,ArrowUpRight,PanelLeftClose,MapPin,RefreshCw,X,Clock3,Truck,Users,BookOpen,CalendarDays,ShieldCheck,Radio,Building2,GraduationCap,SlidersHorizontal} from 'lucide-react';
import {secureLogout} from '../../lib/secure-logout';
import {moduleAllowed} from '../../lib/roles';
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
import {enterpriseSections,enterpriseSectionAllowed,enterpriseRoles} from '../../lib/academy-enterprise';
import logo from './mark.png';
import './signature.css';

type Props={records:R[];employeeId:string;role:string;email:string;navigation:SchoolSection[];jump:(page:string,id?:string)=>void;
 view:string;original:ReactNode;refresh:()=>Promise<void>;save:(rows:R[])=>Promise<boolean>;busy:boolean;error:string;
 website:()=>void;campusFilter:string;quick:boolean;setQuick:(v:boolean)=>void;setCampus:(id:string)=>void};
const departments=[
 ['Command','overview','Campus management'],['Instruction','courses','Classroom, yard and road'],
 ['Admissions','leads','Recruiting and enrollment'],['Workforce','timeclock','Staff and payroll'],
 ['Assurance','tpr','Compliance and readiness'],['Intelligence','intelligence','Briefings and reports']
];
const icons=[Building2,BookOpen,GraduationCap,Clock3,ShieldCheck,Radio];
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
 const campus=campuses.find(c=>c.id===activeCampus)||campuses.find(c=>c.id===p.records.find(r=>r.id===params.get('record'))?.campusId)||campuses.find(c=>/greensboro/i.test(c.name))||campuses[0];
 const cid=campus?.id;
 const records=p.records.filter(r=>r.kind==='campuses'?r.id===cid:r.kind==='staff'?r.campusIds?.includes(cid):campusOf(r,p.records)===cid);
 useEffect(()=>{
  const id=drawer||params.get('record');
  if(id&&records.some(r=>r.kind==='students'&&r.id===id))setRecent(prev=>[id,...prev.filter(x=>x!==id)].slice(0,5));
 },[drawer,url]);
 const student=records.find(x=>x.kind==='students'&&x.id===drawer);
 const requested=params.get('surface')||(params.get('view')?'tool':home);
 const enterpriseSection=params.get('section')||'enrollment';
 const page=requested==='enterprise'&&enterpriseSectionAllowed(p.role,enterpriseSection)||requested==='teach'&&can('courses')||requested==='command'&&management||requested==='board'&&can('dispatch')||requested==='tool'||requested==='one'?requested:home;
 const section=p.navigation.find(s=>s.pages.some(q=>q.id===p.view));
 const title=page==='enterprise'?enterpriseSections.find(s=>s.id===enterpriseSection)?.name||'Administration':page==='one'?'Academy One':page==='command'?'Campus command':page==='teach'?'Instruction':page==='board'?'Rotation board':section?.pages.find(q=>q.id===p.view)?.label||'Workspace';
 function route(target:string,id?:string,nextCampus=page==='tool'&&campuses.some(c=>c.id===p.campusFilter)?p.campusFilter:cid,day?:string){
  const next=new URL(location.href);
  for(const key of ['view','record','surface','day','vehicle','section','lead','application'])next.searchParams.delete(key);
  if(nextCampus)next.searchParams.set('campus',nextCampus);
  if(day)next.searchParams.set('day',day);
  if(target==='enterprise'&&id&&enterpriseSectionAllowed(p.role,id)){next.searchParams.set('surface','enterprise');next.searchParams.set('section',id)}
  else if(['teach','board','command','one'].includes(target))next.searchParams.set('surface',target);
  else if(can(target)){next.searchParams.set('view',target);if(id)next.searchParams.set('record',id);p.jump(target,id)}
  else return;
  history.pushState(null,'',next);setUrl(next);setDrawer('');p.setQuick(false);window.scrollTo(0,0);
 }
 useEffect(()=>{
  if(page!=='tool'||activeCampus)p.setCampus(cid||'All campuses');
 },[cid,page,activeCampus]);
 useEffect(()=>{
  const back=()=>{const next=new URL(location.href);setUrl(next);setDrawer('');p.setQuick(false);const target=next.searchParams.get('view');if(target&&p.navigation.some(s=>s.pages.some(q=>q.id===target))&&can(target))p.jump(target,next.searchParams.get('record')||undefined)};
  const update=()=>setOnline(navigator.onLine);
  const timer=setInterval(()=>setNow(new Date()),15000);
  window.addEventListener('popstate',back);window.addEventListener('online',update);window.addEventListener('offline',update);
  document.body.classList.add('sig-on');
  return ()=>{clearInterval(timer);window.removeEventListener('popstate',back);window.removeEventListener('online',update);window.removeEventListener('offline',update);document.body.classList.remove('sig-on')};
 },[cid,p.records]);
 useEffect(()=>{const target=params.get('view');if(target&&can(target)&&p.navigation.some(s=>s.pages.some(q=>q.id===target))&&target!==p.view)p.jump(target,params.get('record')||undefined)},[url]);
 const timeZone=/dallas|mansfield/i.test(campus?.name)?'America/Chicago':'America/New_York';
 const date=now.toLocaleDateString('en-CA',{timeZone}),time=now.toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'});
 const shared={records,campus,date,time,now,can,guide,employeeId:p.employeeId,route,open:setDrawer,busy:p.busy,save:p.save,role:p.role};
 const items=[['overview','Campus command','command'],['courses','My instruction','teach'],['dispatch','Rotation board','board'],['calendar','School calendar','calendar'],['students','Students','students'],['yard-rotation','Yard turns','yard-rotation'],['closeout','Daily review','closeout']].filter(([id])=>can(id)&&(id!=='overview'||management));
 const nav=<><button onClick={()=>setDrawer('All tools')} aria-label="All tools"><SlidersHorizontal size={18}/><span>All tools</span></button>
 {can('courses')&&<button onClick={()=>route('courses')} aria-label="Classroom attendance"><ClipboardCheck size={18}/><span>Classroom attendance</span></button>}
 <div className="sg-label">Operations</div><button title="Academy One" aria-label="Academy One" aria-current={page==='one'?'page':undefined} onClick={()=>route('one')}><Radio size={18}/><span>Academy One</span></button>{items.map(([id,label,target],i)=>{
 const Icon=({overview:Building2,courses:BookOpen,dispatch:CalendarDays,calendar:CalendarDays,students:Users,'yard-rotation':Truck,closeout:ShieldCheck} as any)[id];
 return <button key={id} title={label} aria-label={label} aria-current={(page===target||page==='tool'&&p.view===target)?'page':undefined} onClick={()=>route(target)}><Icon size={18}/><span>{label}</span></button>})}
 {enterpriseRoles.includes(p.role)&&<><div className="sg-label">Administration & growth</div>{enterpriseSections.filter(s=>s.roles.includes(p.role)).map(s=><div key={s.id} className="ent-department"><button title={s.name} aria-label={s.name} aria-current={page==='enterprise'&&enterpriseSection===s.id?'page':undefined} onClick={()=>route('enterprise',s.id)}><Building2 size={17}/><span>{s.name}</span><ChevronRight size={14}/></button>{page==='enterprise'&&enterpriseSection===s.id&&s.tools.filter(t=>can(t)).map(t=><button className="ent-working" key={t} onClick={()=>route(t)}><span>{p.navigation.flatMap(g=>g.pages).find(q=>q.id===t)?.label||t}</span></button>)}</div>)}</>}
 <div className="sg-label">Departments</div>{departments.map(([label,id,help],i)=>{const Icon=icons[i];return can(id)&&<button key={label} title={help} aria-label={compact?label:undefined} onClick={()=>route(i===0&&management?'command':id)}><small aria-hidden="true">0{i+1}</small><Icon size={18}/><span>{label}</span><ChevronRight size={14}/></button>})}
 </>;
 const changeTheme=(v:string)=>{themeChange(v);writePreference('signature-theme',v)};
 const menu=<><label>Campus<select value={cid||''} onChange={e=>route(page==='enterprise'?'enterprise':page==='one'?'one':home==='tool'?p.view:home,page==='enterprise'?enterpriseSection:undefined,e.target.value)}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>Appearance<select aria-label="Appearance" value={theme} onChange={e=>changeTheme(e.target.value)}><option value="system">Use system</option><option value="light">Signature Light</option><option value="dark">Signature Dark</option><option value="outdoor">Outdoor High Visibility</option></select></label>
 <label>Navigation<select value={guide?'1':'0'} onChange={e=>{setGuide(e.target.value==='1');writePreference('signature-guide',e.target.value)}}><option value="0">Standard Mode</option><option value="1">Guided Mode</option></select></label></>;
 return <div className={'sg sg-shell'+(compact?' narrow':'')} data-theme={theme}>
 <aside className="sg-side"><button className="sg-logo" aria-label="Home" onClick={()=>route(home==='tool'?p.view:home)}><img src={compact?'/favicon.svg':logo} alt="Lone Star Truck Driving Academy"/></button>
 <nav>{nav}</nav><div className="sg-foot"><button onClick={()=>setCompact(!compact)} aria-label={compact?'Expand sidebar':'Collapse sidebar'}><PanelLeftClose size={18}/><span>{compact?'Expand':'Collapse'}</span></button><small>LOCAL &nbsp; / &nbsp; ACADEMY OS 3.0</small></div></aside>
 <div className="sg-body"><header className="sg-bar">
 <button className="sg-mobile" aria-label="Navigation" onClick={()=>setDrawer('Navigation')}><Menu/></button>
 <img className="sg-mobile-logo" src={logo} alt="Lone Star Truck Driving Academy"/><button className="sg-crumb" onClick={()=>setDrawer('All tools')}>Academy OS <ChevronRight size={15}/><b>{title}</b><ChevronDown size={14}/></button>
 <button aria-label="Find anything ⌘ K · Command search" className="sg-search" onClick={()=>p.setQuick(true)}><Search size={17}/><span>Find anything</span><kbd>⌘ K</kbd></button>
 <button className="sg-location" onClick={()=>setDrawer('Profile')}><MapPin size={16}/>{page==='tool'?campuses.find(c=>c.id===p.campusFilter)?.name||(p.campusFilter==='__legacy__'?'Unassigned campus':'All campuses'):campus?.name||'Campus'}<ChevronDown size={14}/></button>
 <div className="sg-notify"><NotificationCenter/></div>
 <button className="sg-profile" aria-label={p.email.slice(0,2).toUpperCase()+' · Profile and appearance'} onClick={()=>setDrawer('Profile')}>{p.email.slice(0,2).toUpperCase()}</button></header>
 {p.error&&<p className="error" role="alert">{p.error}</p>}
 {page==='tool'?<div className="sg-tool">{p.original}</div>:<main className="sg-main">
 <div className="sg-strip"><span>{now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone})}</span>
 <button disabled={sync||p.busy} onClick={async()=>{setSync(true);try{await p.refresh()}finally{setSync(false)}}}><RefreshCw size={14}/>{sync?'Refreshing':online?'Refresh':'Offline'} · {time} {timeZone.endsWith('Chicago')?'CT':'ET'}</button></div>
 {(favorites.length>0||recent.length>0)&&<div className="sg-actions">
 {favorites.map(q=><button key={q.id} onClick={()=>route(q.id)}>★ {q.label}</button>)}
 {can('students')&&recent.map(id=>{
  const s=records.find(r=>r.kind==='students'&&r.id===id);
  return s&&<button key={id} onClick={()=>setDrawer(id)}>Recent · {s.name}</button>
 })}
 </div>}
 {page==='enterprise'&&campus?<Enterprise key={cid+':'+enterpriseSection} {...shared} section={enterpriseSection} initialLead={params.get('lead')||undefined} initialEnrollment={params.get('application')||undefined}/>:page==='one'?<AcademyOne key={cid} {...shared} allRecords={p.records} refresh={p.refresh} initialVehicle={params.get('vehicle')||undefined}/>:page==='board'?<Board {...shared} initialDay={validCalendarDay(params.get('day'))?params.get('day')!:undefined}/>:<Day {...shared} teaching={page==='teach'}/>}

 {p.quick&&<QuickFind records={records} navigation={p.navigation} onClose={()=>p.setQuick(false)} onNavigate={(v,id)=>{p.setQuick(false);if(v==='students'&&id)setDrawer(id);else route(v,id)}}/>}
 </main>}
 </div>
 <div className={instructor?'sg-dock teaching':'sg-dock'}>
 {instructor&&<><button onClick={()=>route('teach')}>Today</button><button onClick={()=>route('students')}>Students</button><button onClick={()=>route('yard-rotation')}>Training</button></>}
 {can('courses')&&<button onClick={()=>route('courses')}><ClipboardCheck size={19}/>Attendance</button>}
 {instructor?<button onClick={()=>route('closeout')}>Closeout</button>:can('dispatch')&&<button onClick={()=>route('board')}><CalendarDays size={19}/>Board</button>}
 <AcademyHelp key={cid} records={records} navigation={p.navigation} onNavigate={route} demo={false}/>
 </div>
 {drawer&&<Dialog key={drawer} close={()=>setDrawer('')} label={student?'Student dossier':drawer}>
 {student?<Dossier {...shared} student={student}/>:drawer==='Profile'?<><h2>{p.role}</h2><p>{p.email}</p>{menu}
 <button className="sg-link" onClick={()=>route('timeclock')}>My time clock <Clock3 size={16}/></button>
 <div className="sg-actions">{p.role==='Owner'&&<button onClick={p.website}>View website preview</button>}<a href="/account">Change password</a>
 {['Owner','Campus manager','Regional admin','Admin assistant'].includes(p.role)&&<><a href="/employee-onboarding">Employee onboarding</a><a href="/onboarding-demo">Employee onboarding demo</a></>}<button onClick={()=>secureLogout()}>Sign out</button></div><small>Academy OS 3.0 · {location.hostname==='academy.ktworldsolutions.com'?'Signature Edition':'Local Signature preview'}</small></>:drawer==='Navigation'?<><nav>{nav}</nav>{menu}</>:p.navigation.map(s=><details key={s.id}><summary>{s.label}</summary>{s.pages.map(q=><div className="sg-row" key={q.id}><button onClick={()=>route(q.id)}>{q.label}<ArrowUpRight size={16}/></button><button aria-label={'Favorite '+q.label} aria-pressed={pins.includes(q.id)} onClick={()=>pin(q.id)}>{pins.includes(q.id)?'★':'☆'}</button></div>)}</details>)}
 </Dialog>}
 </div>
}



