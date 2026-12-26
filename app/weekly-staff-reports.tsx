import {minutes} from '../lib/accountability';
import {yardWeek} from '../lib/yard-rotation';
import {useState} from 'react';
import {activeCampusInstructor,reportAssignment,reportFriday,reportId,reportTypes} from '../lib/campus-workflows';
import {today,type RecordData as R} from '../lib/training';

type Props={records:R[];role:string;busy:boolean;saveMany:(records:R[])=>Promise<boolean>};
const reportFields={
 'Enrollment specialist':['Inquiries, applications, enrollments, and upcoming starts','Funding, paperwork, or follow-up issues','Next week’s enrollment priorities'],
 'Lead instructor':['Attendance, training progress, maneuvers, and testing readiness','Students needing coaching, missed time, or equipment concerns','Next week’s training and testing plan'],
 'Campus manager':['Campus performance, staffing, and operational updates','Issues requiring an owner decision or support','Monday discussion and corrective actions'],
};
export function defaultReportFriday(role:string){
 const date=today();
 const day=new Date(date+'T12:00:00Z');
 const weekday=day.getUTCDay();
 if(weekday===0||weekday===6||weekday===1&&role==='Owner'){
  day.setUTCDate(day.getUTCDate()-((weekday+2)%7));
  return day.toISOString().slice(0,10);
 }
 return reportFriday(date);
}
export function FridayReportsStatus({records,role,onOpen}:{records:R[];role:string;onOpen:()=>void}){
 const friday=defaultReportFriday(role);
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 if(!campuses.length)return null;
 return <section className="panel" aria-label="Friday staff report status">
  <div className="sectionhead"><div><h2>Friday staff reports</h2><p className="muted">Week ending {friday}</p></div><button type="button" onClick={onOpen}>Open Friday Staff Reports</button></div>
  {campuses.map(campus=>{
   const count=reportTypes.filter(type=>records.some(r=>r.id===reportId(campus.id,friday,type))).length;
   return <p key={campus.id}>{campus.name} · <strong>{count} of 3 submitted</strong></p>;
  })}
 </section>;
}
export default function WeeklyStaffReports({records,role,busy,saveMany}:Props){
 const campuses=records.filter(r=>r.kind==='campuses'&&r.status==='Active');
 const [selectedCampus,setCampus]=useState('');
 const [friday,setFriday]=useState(()=>defaultReportFriday(role));
 const [open,setOpen]=useState('');
 const [feedback,setFeedback]=useState('');
 const [fields,setFields]=useState({results:'',concerns:'',actions:''});
 const campus=campuses.find(r=>r.id===selectedCampus)||campuses.find(r=>/greensboro/i.test(r.name))||campuses[0];
 if(!campus)return <p className="panel">No active campus is available in this view.</p>;
 const due=reportFriday(friday)===friday&&friday.length>0&&friday<=reportFriday(today());
 const yard=yardWeek(records,campus.id,friday);
 const setup=reportAssignment(records,campus.id);
 const instructors=records.filter(r=>activeCampusInstructor(r,campus.id));
 const lead=instructors.find(r=>r.id===setup?.leadInstructorId);
 const reportFor=(type:string)=>records.find(r=>r.id===reportId(campus.id,friday,type));
 function reset(){setOpen('');setFeedback('');setFields({results:'',concerns:'',actions:''});}
 return <>
  <section className="panel"><h2>Friday submissions</h2><p className="muted">Each campus owes three reports by the end of Friday, Eastern time. Owners can review them over the weekend and save feedback and action items for Monday.</p>
   <div className="formgrid"><label>Report campus<select value={campus.id} onChange={e=>{setCampus(e.target.value);reset();}}>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <label>Friday ending the report week<input type="date" value={friday} max={reportFriday(today())} onChange={e=>{setFriday(e.target.value);reset();}}/></label></div>
   {['Owner','Campus manager'].includes(role)&&<form onSubmit={async e=>{e.preventDefault();const id=new FormData(e.currentTarget).get('lead');if(id)await saveMany([{...setup,id:'weekly-setup:'+campus.id,kind:'weekly-report-setup',name:campus.name+' weekly reporting assignment',campusId:campus.id,status:'Active',leadInstructorId:id}]);}}>
    <label>Lead instructor for weekly reports<select name="lead" key={setup?.leadInstructorId||campus.id} defaultValue={setup?.leadInstructorId||''} required><option value="">Choose a lead instructor</option>{instructors.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><button disabled={busy||!instructors.length}>Save lead instructor</button>
   </form>}
  </section>
  {!due?<p className="panel">Choose a Friday in the current week or an earlier week.</p>:reportTypes.map(type=>{
   const report=reportFor(type);
   const canSubmit=type==='Lead instructor'?role==='Instructor'&&!!lead:role===type||role==='Owner'&&type==='Campus manager';
   const labels=reportFields[type];
   const submissionDate=report?.submittedAt?new Date(report.submittedAt).toLocaleDateString('en-CA',{timeZone:'America/New_York'}):'';
   const state=report?(submissionDate>friday?'Submitted late':'Submitted'):friday<today()?'Overdue':friday===today()?'Due today':'Due Friday';
   return <section className="panel" key={type}><div className="sectionhead"><h2>{type}</h2><span className="badge">{state}</span></div>
    {type==='Lead instructor'&&role!=='Enrollment specialist'&&<p className="muted">{lead?'Assigned to '+lead.name:'A campus manager or owner must select the lead instructor.'}</p>}
    {report?.results&&<><p><strong>{labels[0]}</strong><br/>{report.results}</p><p><strong>{labels[1]}</strong><br/>{report.concerns}</p><p><strong>{labels[2]}</strong><br/>{report.actions}</p><p className="muted">Submitted {submissionDate} by {report.submittedBy}</p></>}
    {report?.feedback&&<p><strong>Owner feedback and Monday action items</strong><br/>{report.feedback}</p>}
    {!report&&canSubmit&&open!==type&&<button type="button" onClick={()=>{reset();setOpen(type);}}>Prepare report</button>}
    {type==='Campus manager'&&['Campus manager','Regional admin','Owner'].includes(role)&&<VerifiedWeek key={campus.id+friday} campusId={campus.id} friday={friday} append={!report&&canSubmit?summary=>{setOpen(type);setFields(f=>({...f,results:f.results.includes(summary)?f.results:[f.results,summary].filter(Boolean).join('\n')}))}:undefined}/>}
    {type==='Lead instructor'&&(yard.turns>0||yard.updates.length>0||yard.coaching.length>0)&&<details>
     <summary>Yard handoff · {yard.turns} turns · {yard.driving} driving min · {yard.observing} observation min</summary>
     {yard.coaching.length>0&&<p><strong>Maneuver coaching</strong><br/>{yard.coaching.join('; ')}</p>}
     {yard.updates.map(r=><p key={r.id}><strong>{r.date} · {records.find(s=>s.id===r.employeeId)?.name||r.name}</strong><br/>{r.notes}</p>)}
     {!report&&canSubmit&&<button type="button" onClick={()=>{setOpen(type);setFields(f=>({...f,results:[f.results,'Yard: '+yard.turns+' completed turns, '+yard.driving+' driving minutes, '+yard.observing+' observation minutes.',yard.coaching.length?'Coaching: '+yard.coaching.join('; '):'',...yard.updates.map(r=>r.date+' · '+r.name+': '+r.notes)].filter(Boolean).join('\n').slice(0,4000)}));}}>Add yard handoff to draft</button>}
    </details>}
    {!report&&canSubmit&&open===type&&<form onSubmit={async e=>{e.preventDefault();if(await saveMany([{id:reportId(campus.id,friday,type),kind:'weekly-reports',name:type+' weekly report',campusId:campus.id,status:'Submitted',reportType:type,friday,...fields}]))reset();}}>
     {(['results','concerns','actions'] as const).map((key,i)=><label key={key}>{labels[i]}<textarea required value={fields[key]} maxLength={4000} onChange={e=>setFields({...fields,[key]:e.target.value})}/></label>)}
     <button className="primary" disabled={busy}>Submit Friday report</button>
    </form>}
    {report&&role==='Owner'&&open!==type&&<button type="button" onClick={()=>{reset();setOpen(type);setFeedback(report.feedback||'');}}>Review and add feedback</button>}
    {report&&role==='Owner'&&open===type&&<form onSubmit={async e=>{e.preventDefault();if(await saveMany([{...report,feedback}]))reset();}}>
     <label>Feedback and Monday action items<textarea required maxLength={4000} value={feedback} onChange={e=>setFeedback(e.target.value)}/></label><button className="primary" disabled={busy}>Save owner feedback</button>
    </form>}
   </section>;
  })}
 </>;
}

function VerifiedWeek({campusId,friday,append}:{campusId:string;friday:string;append?:(summary:string)=>void}){
 const [report,set]=useState<any>(),[error,warn]=useState(''),[busy,lock]=useState(false);
 async function load(){
  lock(true);warn('');set(null);
  try{
   const response=await fetch('/api/academy-one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'accountability',op:'week',campusId,friday})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Weekly data unavailable.');
   set(result);
  }catch(e:any){warn(e.message)}finally{lock(false)}
 }
 const summary=report&&[report.from+' through '+friday,report.blocks+' confirmed or completed assignments',report.verified+' signed sessions',report.pending+' awaiting verification',report.verified?('Verified minutes · range '+minutes(report.range)+' · road '+minutes(report.road)+' · observation '+minutes(report.observation)+' · waiting '+minutes(report.waiting)+' · other instruction '+minutes(report.other)+' · pauses and breaks '+minutes(report.interruptions)):'Actual minutes unknown'].join(' / ');
 return <section aria-label="Weekly training evidence">
 <button type="button" disabled={busy} onClick={load}>Review weekly training evidence</button>
 {error&&<p role="alert">{error}</p>}
 {report&&<><p>{summary}</p>
 <p>Signed activity only. Missing records are unknown. Review attendance, readiness, training stage and equipment before comparing students. Differences alone do not establish misconduct.</p>
 {['students','vehicles','instructors'].map(key=><details key={key}>
 <summary>Driving minutes by {key} ({report[key].length})</summary>
 {report[key].map((r:any)=><p key={r.id}><strong>{r.name}</strong> · {r.blocks} blocks · {r.sessions?minutes(r.driving)+' driving / '+minutes(r.observation)+' observing / '+minutes(r.waiting)+' waiting':'No signed activity'}</p>)}
 </details>)}
 {append&&<button type="button" onClick={()=>append(summary)}>Add evidence summary to draft</button>}
 </>}
 </section>
}
