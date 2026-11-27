import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,CheckCircle2,ClipboardList,GraduationCap,LayoutDashboard,Play,Truck,Users} from 'lucide-react';
import transcript from './public-demo-transcript.json';
import './public-demo.css';

const campuses=[
 {name:'Greensboro',area:'North Carolina',active:18,ready:4,reports:3,start:'Nov 30'},
 {name:'Dallas',area:'Texas',active:24,ready:6,reports:2,start:'Dec 7'},
 {name:'Mansfield',area:'Texas',active:12,ready:3,reports:3,start:'Dec 14'},
];
const chapters=[
 {name:'Campus overview',title:'See the whole school at once',intro:'Switch campuses to see the same workflow with a local roster and workload.',icon:LayoutDashboard},
 {name:'Student progress',title:'Follow a student from inquiry to graduation',intro:'One record follows enrollment, classroom, yard, road and testing.',icon:GraduationCap},
 {name:'Yard & testing',title:'Grade the maneuver. Then book the test.',intro:'See what a student can do, what needs practice, and who is ready for an official test.',icon:Truck},
 {name:'Friday reports',title:'Turn Friday reports into Monday decisions',intro:'Enrollment, training and campus operations each have a required weekly report.',icon:ClipboardList},
 {name:'Staff operations',title:'Give staff one place to work',intro:'Show the employee time clock, onboarding and campus-level staff workflows.',icon:Users},
 {name:'Cost & rollout',title:'One system for every campus',intro:'A shared setup gives owners one school-wide view and staff a consistent workflow.',icon:CheckCircle2},
];
const learners=[
 {name:'Jordan Ellis',stage:'Yard',hours:50,practice:'Offset backing · needs coaching'},
 {name:'Riley Brooks',stage:'Road',hours:50,practice:'Mirror checks · independent'},
 {name:'Morgan Reed',stage:'Classroom',hours:40,practice:'Theory final · upcoming'},
];
const maneuvers=[['Straight-line backing','Proficient','Independent mirror checks and corrections.'],['Offset backing — left','Needs coaching','Set up wider and pause to recheck the trailer angle.'],['Offset backing — right','Not evaluated','Record a separate evaluation during the next yard session.'],['90° alley dock','Practicing','Review setup and pull-up timing.']];
const reports=[
 {title:'Enrollment specialist',text:'Six inquiries, three applications, and two confirmed starts. One student is waiting for a funding authorization.'},
 {title:'Lead instructor',text:'Classroom covered vehicle systems. The yard team reported that three students need extra offset practice. Two students are ready for a test review.'},
 {title:'Campus manager',text:'Confirm truck coverage, review the funding hold, and agree on offset practice groups at Monday’s meeting.'},
];
const staffViews=[
 {title:'Time Clock',text:'Select the assigned campus, clock in, start or end an unpaid meal, and clock out. Supervisors can review the timesheet before payroll.'},
 {title:'Employee Onboarding',text:'Create a hiring case, assign it to a campus, track secure employee paperwork, and route the case through HR and manager review.'},
 {title:'Campus staffing',text:'Roster instructors by campus, show classroom and yard coverage, and assign one lead instructor to consolidate the weekly training report.'},
];
const narrationAsset={url:'/leadership-narration.mp3',starts:[0,14.953,31.802,50.377,67.966,83.281]};

export default function PublicDemo(){
 const [chapter,setChapter]=useState(0);
 const [scope,setScope]=useState('All campuses');
 const [student,setStudent]=useState(0);
 const [maneuver,setManeuver]=useState(0);
 const [report,setReport]=useState(0);
 const [staff,setStaff]=useState(0);
 const [playing,setPlaying]=useState(false);
 const [audioError,setAudioError]=useState(false);
 const audio=useRef<HTMLAudioElement>(null);
 const current=chapters[chapter];
 const scoped=campuses.filter(c=>scope==='All campuses'||c.name===scope);
 const localCampus=scoped.length===1?scoped[0].name:'Greensboro';
 useEffect(()=>{
  document.title='Academy OS · Lone Star leadership preview';
  const robots=document.createElement('meta');
  robots.name='robots';robots.content='noindex, nofollow';document.head.append(robots);
  return()=>{robots.remove();window.speechSynthesis?.cancel();};
 },[]);
 function choose(index:number){
  window.speechSynthesis?.cancel();
  setPlaying(false);setChapter(index);
  if(audio.current){
   audio.current.pause();
   if(Number.isFinite(audio.current.duration))audio.current.currentTime=narrationAsset.starts[index];
  }
 }
 function play(){
  if(audio.current&&!audioError){
   const player=audio.current;
   if(player.paused){
    const starts=narrationAsset.starts;
    if(player.currentTime<starts[chapter]||player.currentTime>=(starts[chapter+1]??Infinity))player.currentTime=starts[chapter];
    void player.play().catch(()=>{setAudioError(true);});
   }else player.pause();
   return;
  }
  if(!window.speechSynthesis)return;
  if(playing){window.speechSynthesis.cancel();setPlaying(false);return;}
  const speak=(index:number)=>{
   const synth=window.speechSynthesis;
   const speech=new SpeechSynthesisUtterance(transcript[index]);
   const voices=synth.getVoices().filter(v=>/^en(-|$)/i.test(v.lang));
   const preferred=voices.find(v=>/siri|natural|neural|premium|enhanced/i.test(v.name))||voices.find(v=>/ava|samantha|google us english/i.test(v.name))||voices[0];
   if(preferred)speech.voice=preferred;
   speech.rate=.97;
   speech.onend=()=>{if(index+1<chapters.length){setChapter(index+1);speak(index+1);}else setPlaying(false);};
   speech.onerror=()=>setPlaying(false);
   synth.speak(speech);
  };
  setPlaying(true);speak(chapter);
 }
 return <main className="leadership-preview">
  <div className="leadership-shell">
   <div className="leadership-brand"><span className="leadership-mark">★</span><div><strong>Academy OS</strong><small>Lone Star Truck Driving Academy</small></div><span className="leadership-preview-label">Leadership preview</span></div>
   <section className="leadership-hero">
    <div><h1>Run every campus from one place.</h1><p>Take a short walkthrough or explore the dashboard at your own pace. The student, staff and activity records in this preview are fictional.</p></div>
    <button className="leadership-play" onClick={play}><Play size={18} aria-hidden="true"/>{playing?'Pause narration':'Play narrated walkthrough'}</button>
   </section>
   {<audio ref={audio} preload="metadata" src={narrationAsset.url} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setAudioError(true)} onTimeUpdate={e=>{const t=e.currentTarget.currentTime;const active=narrationAsset.starts.findLastIndex(start=>start<=t);if(active>=0)setChapter(active);}}/>}
   {audioError&&<p role="status">Recorded narration is unavailable. Select Play to try your device’s narration.</p>}
   <div className="leadership-workspace">
    <nav aria-label="Demo chapters" className="leadership-chapters">{chapters.map(({name,icon:Icon},i)=><button key={name} aria-current={chapter===i?'step':undefined} onClick={()=>choose(i)}><Icon size={18} aria-hidden="true"/>{name}</button>)}</nav>
    <section className="leadership-stage" aria-label={current.name}>
     <div className="leadership-stage-head"><div><h2>{current.title}</h2><p>{current.intro}</p></div><label>Campus view<select value={scope} onChange={e=>setScope(e.target.value)}><option>All campuses</option>{campuses.map(c=><option key={c.name}>{c.name}</option>)}</select></label></div>
     {chapter===0&&<><div className="leadership-metrics">{[['Active students',scoped.reduce((n,c)=>n+c.active,0)],['Ready for testing',scoped.reduce((n,c)=>n+c.ready,0)],['Friday reports in',scoped.reduce((n,c)=>n+c.reports,0)+' / '+(scoped.length*3)]].map(([name,value])=><div key={name}><span>{name}</span><strong>{value}</strong></div>)}</div><div className="leadership-campus-grid">{scoped.map(c=><button key={c.name} onClick={()=>setScope(c.name)}><strong>{c.name}</strong><small>{c.area} · Next start {c.start}</small><span>{c.active} active · {c.ready} test ready <ArrowRight size={15} aria-hidden="true"/></span></button>)}</div></>}
     {chapter===1&&<><div className="leadership-pills" aria-label="Sample students">{learners.map((p,i)=><button key={p.name} aria-pressed={student===i} onClick={()=>setStudent(i)}>{p.name}</button>)}</div><div className="leadership-detail"><strong>{learners[student].name} · {localCampus}</strong><dl><div><dt>Current stage</dt><dd>{learners[student].stage}</dd></div><div><dt>Verified classroom instruction</dt><dd>{learners[student].hours} hours</dd></div><div><dt>Next training focus</dt><dd>{learners[student].practice}</dd></div></dl><p>Example attendance trail: 40 hours in week one, 8 on Monday, and 2 on Tuesday. A Wednesday entry added by mistake is voided with a reason and remains visible in the audit history.</p></div></>}
     {chapter===2&&<><label className="leadership-field">Maneuver<select value={maneuver} onChange={e=>setManeuver(Number(e.target.value))}>{maneuvers.map(([name],i)=><option value={i} key={name}>{name}</option>)}</select></label><div className="leadership-detail"><strong>{maneuvers[maneuver][0]} · {maneuvers[maneuver][1]}</strong><p>{maneuvers[maneuver][2]}</p></div><div className="leadership-detail"><strong><CalendarDays size={18} aria-hidden="true"/> Sample test appointment</strong><dl><div><dt>Student</dt><dd>Riley Brooks · Ready</dd></div><div><dt>When and where</dt><dd>Dec 4, 9–10 a.m. · {localCampus} test site</dd></div><div><dt>Examiner</dt><dd>Taylor Morgan</dd></div></dl></div></>}
     {chapter===3&&<><div className="leadership-pills" aria-label="Friday reporting roles">{reports.map((r,i)=><button key={r.title} aria-pressed={report===i} onClick={()=>setReport(i)}>{r.title}</button>)}</div><div className="leadership-detail"><strong>{reports[report].title} · {localCampus}</strong><p>{reports[report].text}</p><p><b>Owner feedback for Monday</b><br/>Confirm truck availability and reserve time for coached offset practice.</p></div></>}
     {chapter===4&&<><div className="leadership-pills" aria-label="Staff workflows">{staffViews.map((item,i)=><button key={item.title} aria-pressed={staff===i} onClick={()=>setStaff(i)}>{item.title}</button>)}</div><div className="leadership-detail"><strong>{staffViews[staff].title} · {localCampus}</strong><p>{staffViews[staff].text}</p></div></>}
     {chapter===5&&<><div className="leadership-metrics"><div><span>Current subscription example</span><strong>$300/mo</strong></div><div><span>Annual subscription equivalent</span><strong>$3,600</strong></div><div><span>Proposed Academy OS subscription</span><strong>$0</strong></div></div><div className="leadership-detail"><strong>Shared workflow, campus-specific access</strong><p>Owners can review the whole school. Campus teams can focus on their assigned location. Review hosting, messaging and payment processing costs before switching.</p></div></>}
     <details className="leadership-transcript"><summary>Read narration for this chapter</summary><p>{transcript[chapter]}</p></details>
     <div className="leadership-controls"><button onClick={()=>choose(chapter-1)} disabled={chapter===0}><ArrowLeft size={16}/> Previous</button><span>{chapter+1} of {chapters.length}</span><button onClick={()=>choose(chapter===chapters.length-1?0:chapter+1)}>{chapter===chapters.length-1?'Start over':'Next'} <ArrowRight size={16}/></button></div>
    </section>
   </div>
  </div>
 </main>;
}
