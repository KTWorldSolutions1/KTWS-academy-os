'use client';
import OutreachCalendar,{useOutreach} from './outreach-calendar';
import {useState} from 'react';
import {pendingDeferrals} from '../lib/application-hold';
import {moduleAllowed} from '../lib/roles';
import {validCalendarDay} from '../lib/group-plan';
import type {RecordData as R} from '../lib/training';
import {ANNOUNCEMENT_AUDIENCES,ANNOUNCEMENT_LEVELS,CLOSURE_REASONS,calendarEntries,validateCalendarRecord,studentFacingNotices} from '../lib/school-calendar';
import {Bell,CalendarDays,ChevronLeft,ChevronRight,Gift,LockKeyhole,MapPin,Megaphone,Plus,ShieldCheck,TriangleAlert} from 'lucide-react';

type Props={records:R[];role:string;demo:boolean;busy:boolean;saveMany:(list:R[])=>Promise<boolean>;onNavigate:(page:string)=>void};
const format=(date:Date)=>date.toISOString().slice(0,10);
const initialDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const daysInMonth=(year:number,month:number)=>new Date(Date.UTC(year,month,0)).getUTCDate();
const pretty=(ymd:string)=>new Date(ymd+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
export default function SchoolCalendar({records,role,demo,busy,saveMany,onNavigate}:Props){
 const today=initialDay(),params=typeof location!=='undefined'&&!demo?new URLSearchParams(location.search):null;
 const requestedDay=params?.get('day'),initial=validCalendarDay(requestedDay)?requestedDay:today;
 const [visibleMonth,setVisibleMonth]=useState(initial.slice(0,7)),[selectedDay,setSelectedDay]=useState(initial);
 const [campusId,setCampusId]=useState(params?.get('campus')||''),[editor,setEditor]=useState<'Announcement'|'Closure'|'Staff birthday'|null>(null);
 const [editing,setEditing]=useState<R|null>(null),[result,setResult]=useState(''),[error,setError]=useState('');
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const campus=campuses.find(r=>r.id===campusId)||campuses[0];
 const scoped=records.filter(r=>r.kind==='campuses'||r.campusId===campus?.id||r.kind==='staff'&&(r.campusIds||[]).includes(campus?.id));
 const [year,month]=visibleMonth.split('-').map(Number);
 const monthDays=daysInMonth(year,month),startOffset=new Date(Date.UTC(year,month-1,1)).getUTCDay(),cells=Array.from({length:Math.ceil((startOffset+monthDays)/7)*7},(_,i)=>i-startOffset+1);
 const instructor=role==='Instructor';
 const manage=['Owner','Regional admin','Campus manager'].includes(role);
 const outreach=useOutreach(instructor?'':campus?.id||'',demo);
 const reviews=pendingDeferrals(scoped,campus?.id,role).filter(x=>x.day.startsWith(visibleMonth+'-')).map(x=>({
  id:x.id+':deferral',date:x.day,label:x.name,category:'Deferral review',campusId:campus.id,status:'Waitlist',description:'Internal review only',application:x.id
 }));
 const all=[...reviews,...calendarEntries(scoped,year,month).filter(e=>manage||!e.private),...outreach.data.events.flatMap(e=>Array.from({length:monthDays},(_,i)=>visibleMonth+'-'+String(i+1).padStart(2,'0')).filter(d=>d>=e.date&&d<=e.endDate).map(date=>({id:e.id+':'+date,date,label:e.name,category:'Outreach',campusId:campus?.id||'',status:e.status,description:e.location+(e.start?' · '+e.start+'–'+e.end+' ET':'')})))],byDay=all.filter(x=>x.date===selectedDay);
 const notices=scoped.filter(r=>['announcements','closures'].includes(r.kind)).sort((a,b)=>String(b.startDate).localeCompare(String(a.startDate)));
 const preview=campus?studentFacingNotices(scoped,campus.id,today):[];
 function move(offset:number){const d=new Date(Date.UTC(year,month-1+offset,1));const value=d.toISOString().slice(0,7);setVisibleMonth(value);setSelectedDay(value+'-01');}
 function start(kind:'Announcement'|'Closure'|'Staff birthday'){
  setResult('');setError('');setEditor(kind);
  const eventDate=selectedDay||today;
  if(kind==='Staff birthday'){setEditing(null);return;}
  setEditing({id:crypto.randomUUID(),kind:kind==='Announcement'?'announcements':'closures',name:'',campusId:campus?.id||'',status:kind==='Announcement'?'Draft':'Planned',
   priority:'Information',audience:'Students',reason:'Weather',startDate:eventDate,endDate:eventDate,body:'',publishOnPortal:true,notes:[]});
 }
 function update(value:Partial<R>){setEditing(e=>e?{...e,...value}:e);}
 async function save(){
  if(!editing)return;
  const issue=validateCalendarRecord(editing);
  if(issue){setError(issue);return;}
  if(await saveMany([editing])){setResult(editing.kind==='closures'&&editing.status==='Confirmed'?'Confirmed campus closure for '+campus?.name+'. Planned and confirmed school training blocks in this date range are cancelled; completed training remains. DMV bookings are flagged for management review and remain scheduled.':'Saved '+(editing.kind==='closures'?'campus closure':'school announcement')+' for '+campus?.name+'. Students see only notices that are published and in their current date window.');setEditor(null);setEditing(null);}
  else setError('Could not save. Check the workspace error above.');
 }
 async function saveBirthday(staffId:string,mmdd:string,permission:boolean){
  const staff=records.find(r=>r.id===staffId&&r.kind==='staff');
  if(!staff){setError('Select a staff member.');return;}
  const record={...staff,birthdayMonthDay:mmdd,birthdayCalendarOptIn:permission};
  const issue=validateCalendarRecord(record);
  if(issue){setError(issue);return;}
  if(await saveMany([record])){setResult('Birthday preference saved for '+staff.name+'. It is visible only to authorized campus management.');setEditor(null);}
  else setError('Could not save staff birthday preference.');
 }
 const first=visibleMonth+'-01';
 return <div className="academy-calendar-page">
  <section className="panel"><div className="sectionhead"><div><p className="muted">Select a day · Eastern time. Scheduled blocks do not grant training credit.</p></div><CalendarDays size={25}/></div>
   <div className="calendar-toolbar"><label>Campus<select value={campus?.id||''} onChange={e=>{setCampusId(e.target.value);setEditor(null);setResult('');}}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <div className="calendar-month-switch"><button type="button" aria-label="Previous month" onClick={()=>move(-1)}><ChevronLeft size={20}/></button><h3>{new Date(first+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})}</h3><button type="button" aria-label="Next month" onClick={()=>move(1)}><ChevronRight size={20}/></button><button onClick={()=>{setVisibleMonth(today.slice(0,7));setSelectedDay(today);}}>Today</button></div></div>
   <div className="academy-calendar-grid">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><div key={d} className="academy-calendar-weekday">{d}</div>)}
    {cells.map((d,i)=>{const active=d>=1&&d<=monthDays,date=active?visibleMonth+'-'+String(d).padStart(2,'0'):'';const entries=all.filter(e=>e.date===date).sort((a,b)=>Number(b.category==='Supplemental training')-Number(a.category==='Supplemental training'));return <button type="button" key={i} className={'academy-calendar-cell '+(!active?'empty':'')+(date===selectedDay?' selected':'')+(date===today?' today':'')} disabled={!active} onClick={()=>setSelectedDay(date)}><strong>{active?d:''}</strong>{entries.slice(0,4).map(e=><span key={e.id} className={'calendar-pill '+e.category.toLowerCase().replace(/ /g,'-')} title={e.label}>{e.category.includes('birthday')?<Gift size={12}/>:null}{e.label}</span>)}{entries.length>4&&<small>+{entries.length-4} more</small>}</button>;})}
   </div>
   {campus&&role!=='Instructor'&&role!=='Front desk'&&<p className="calendar-export-note"><a href={'/api/calendar/export?campusId='+encodeURIComponent(campus.id)} download>Export school calendar (.ics) for Outlook / Google</a> — includes non-sensitive class dates, confirmed campus closures and published staff announcements. Student birthdays and personal appointments are excluded.</p>}
   <div className="academy-calendar-key">{['Class start','Class end','Appointment','Task','Closure','Announcement','Outreach','Supplemental training','Full-day training',...(manage?['Student birthday','Staff birthday']:[])].map(x=><span key={x} className={'calendar-key '+x.toLowerCase().replace(/ /g,'-')}>{x}</span>)}</div>
   <div className="calendar-detail" aria-label="Selected day schedule" role="region"><div className="sectionhead"><h3>{selectedDay?pretty(selectedDay):'Select a day'}</h3><span className="badge">{byDay.length} events</span></div>
    {campus&&!demo&&moduleAllowed(role,'dispatch')&&<p><a href={'/?campus='+encodeURIComponent(campus.id)+'&surface=board&day='+encodeURIComponent(selectedDay)}>Open rotation board for this day</a></p>}
    {byDay.length?byDay.map(item=>{const dmvReview=item.category==='Appointment'&&records.find(r=>r.id+':Appointment'===item.id)?.closureReviews?.some((x:any)=>x.status==='Management review required');return <div key={item.id} className="vault-doc-row"><div><b>{item.label}</b>{'application' in item&&<a href={'/?surface=enterprise&section=enrollment&campus='+encodeURIComponent(campus.id)+'&application='+encodeURIComponent(String(item.application))}>Review deferred application</a>}<small>{item.category} {item.category==='Student birthday'||item.category==='Staff birthday'?' · private management view':''} · {item.status||'Scheduled'}{item.description?' · '+item.description:''}</small>{manage&&dmvReview&&<small className="notice">Closure overlap — management review required. Appointment remains scheduled.</small>}</div><span className="badge">{item.date}</span></div>}):<p className="muted">No recorded events for this day.</p>}</div>
  </section>
  {!instructor&&<OutreachCalendar scope={outreach} role={role} demo={demo}/>}
  {!instructor&&<section className="panel calendar-publishing"><div className="sectionhead"><div><p className="eyebrow">ANNOUNCEMENTS • STUDENT PORTAL BANNERS</p><h2>Publish campus notices and closures</h2><p className="muted">Send only current, published announcements to students assigned to this campus. Confirmed closures appear as portal banners, cancel uncompleted classroom, yard and road training blocks, and suppress attendance rosters. DMV test bookings remain scheduled and are flagged for management review. Employee shifts and completed training evidence are preserved.</p></div><Megaphone size={27}/></div>
   {manage&&<div className="reportactions"><button className="primary" onClick={()=>start('Announcement')}><Plus size={16}/> New announcement</button><button onClick={()=>start('Closure')}><TriangleAlert size={16}/> Record closure</button><button onClick={()=>start('Staff birthday')}><Gift size={16}/> Add staff birthday</button></div>}
   {!manage&&<p className="notice"><LockKeyhole size={16}/> Only management can publish schoolwide announcements or change closure records.</p>}
   {editor==='Staff birthday'&&manage&&<StaffBirthdayEditor campusStaff={scoped.filter(r=>r.kind==='staff')} save={saveBirthday} cancel={()=>setEditor(null)}/>}
   {editor!==null&&editor!=='Staff birthday'&&editing&&manage&&<form className="vault-upload" onSubmit={e=>{e.preventDefault();save();}}>
    <h3>{editor==='Closure'?'School closure notice':'Campus announcement'}</h3>
    <label>Title<input required maxLength={200} value={editing.name} onChange={e=>update({name:e.target.value})} placeholder={editor==='Closure'?'Weather closure — campus closed':'Orientation reminder'}/></label>
    <div className="formgrid"><label>Start date<input type="date" value={editing.startDate} onChange={e=>update({startDate:e.target.value})}/></label><label>End date<input type="date" value={editing.endDate} onChange={e=>update({endDate:e.target.value})}/></label>
    {editor==='Announcement'?<><label>Priority<select value={editing.priority} onChange={e=>update({priority:e.target.value})}>{ANNOUNCEMENT_LEVELS.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Audience<select value={editing.audience} onChange={e=>update({audience:e.target.value})}>{ANNOUNCEMENT_AUDIENCES.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Publishing status<select value={editing.status} onChange={e=>update({status:e.target.value})}><option>Draft</option><option>Published</option><option>Archived</option></select></label></>:
    <><label>Closure reason<select value={editing.reason} onChange={e=>update({reason:e.target.value})}>{CLOSURE_REASONS.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Closure status<select value={editing.status} onChange={e=>update({status:e.target.value})}><option>Planned</option><option>Confirmed</option><option>Cancelled</option></select></label></>}</div>
    <label>Message for the school<textarea required maxLength={editor==='Announcement'?2500:1500} rows={4} value={editing.body} onChange={e=>update({body:e.target.value})} placeholder={editor==='Closure'?'The training yard and classroom are closed on the listed dates. Check with the campus for adjusted instruction.':'Please see your class instructor for details.'}/></label>
    <label className="checkboxlabel"><input type="checkbox" checked={editing.publishOnPortal===true} onChange={e=>update({publishOnPortal:e.target.checked})}/> Show in the authenticated student portal while active</label>
    <div className="reportactions"><button className="primary" disabled={busy} type="submit">Save {editor==='Closure'?'closure':'announcement'}</button><button type="button" onClick={()=>{setEditor(null);setEditing(null);}}>Cancel</button></div>
   </form>}
   {result&&<p className="notice" role="status">{result}</p>}{error&&<p className="error" role="alert">{error}</p>}
   <h3>Currently visible to enrolled students</h3>{preview.length?preview.map(n=><article className={'portal-notice-preview '+(n.priority==='Urgent'?'urgent':'')} key={n.id}><span>{n.kind==='closures'?'CAMPUS CLOSURE':n.priority.toUpperCase()+' ANNOUNCEMENT'}</span><h3>{n.title}</h3><p>{n.body}</p><small>{n.startDate} – {n.endDate} · {campus?.name}</small></article>):<p className="muted">Nothing published to the student portal for today's date.</p>}
   <h3>Saved notices and closure history</h3>{notices.map(n=><div key={n.id} className="vault-doc-row"><div><b>{n.name}</b><small>{n.kind==='closures'?'Closure':'Announcement'} · {n.startDate} to {n.endDate} · {n.status} {n.publishOnPortal?'· Portal eligible':'· Internal'}</small></div>{manage&&<button onClick={()=>{setEditor(n.kind==='closures'?'Closure':'Announcement');setEditing({...n});setError('');}}>Edit</button>}</div>)}
   <p className="footnote"><ShieldCheck size={15}/> Confirmed closures require a manager to reconcile class start/end dates, instructor shifts, student attendance and state minimum instructional hours separately. Publishing a portal banner does not alter training hours or automatically message students.</p>
  </section>}
 </div>;
}
function StaffBirthdayEditor({campusStaff,save,cancel}:{campusStaff:R[];save:(id:string,mmdd:string,permission:boolean)=>Promise<void>;cancel:()=>void}){
 const [id,setId]=useState(campusStaff[0]?.id||''),staff=campusStaff.find(s=>s.id===id);
 const [md,setMd]=useState(staff?.birthdayMonthDay||''),[permission,setPermission]=useState(staff?.birthdayCalendarOptIn===true);
 return <form className="vault-upload" onSubmit={e=>{e.preventDefault();save(id,md,permission);}}><h3>Private staff birthday</h3><p className="muted">Record month/day only, and only after an employee approves it being shown to authorized school managers. Do not publish another person's birthday in the student portal.</p>
 <label>Employee<select value={id} onChange={e=>{const r=campusStaff.find(s=>s.id===e.target.value);setId(e.target.value);setMd(r?.birthdayMonthDay||'');setPermission(r?.birthdayCalendarOptIn===true);}}>{campusStaff.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
 <label>Birthday (MM-DD)<input value={md} onChange={e=>setMd(e.target.value)} placeholder="MM-DD" pattern="[0-1][0-9]-[0-3][0-9]" required/></label>
 <label className="checkboxlabel"><input type="checkbox" checked={permission} onChange={e=>setPermission(e.target.checked)}/> Employee approved staff-calendar birthday display</label>
 <div className="reportactions"><button className="primary" disabled={!id||!permission}>Save approved birthday</button><button type="button" onClick={cancel}>Cancel</button></div></form>;
}



