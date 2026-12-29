import {useMemo,useState} from 'react';
import {classroomColumns,exchangeCSV,instructionalExchange,previewClassroom} from '../lib/polischool-bridge';
import type {RecordData as R} from '../lib/training';

const download=(name:string,data:string)=>{const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
export default function PoliSchoolBridge({records,campus,date,busy,saveMany}:{records:R[];campus:string;date:string;busy:boolean;saveMany:(rows:R[])=>Promise<boolean>}){
 const [from,setFrom]=useState(date),[to,setTo]=useState(date);
 const [raw,setRaw]=useState(''),[file,setFile]=useState(''),[confirmed,setConfirmed]=useState(''),[message,setMessage]=useState('');
 const preview=useMemo(()=>previewClassroom(raw,records,campus,new Date().toISOString()),[raw,records,campus]);
 const fingerprint=JSON.stringify(preview.rows.map(({student,session})=>[student.id,student.revision,session.externalAttendanceId,session.date,session.hours,session.attendance,session.start,session.end,session.instructor,session.reconciliationSource]));
 const approved=!!confirmed&&confirmed===fingerprint;
 const data=useMemo(()=>instructionalExchange(records,campus,from,to),[records,campus,from,to]);
 const campusName=records.find(r=>r.id===campus)?.name||campus;
 const suffix=campusName.replace(/[^a-z0-9]+/gi,'-')+'-'+from+'-to-'+to+'.csv';
 async function load(f:File|undefined){setConfirmed('');setMessage('');setRaw('');setFile('');if(!f)return;if(f.size>250000){setMessage('Use a normalized CSV under 250 KB, at most 60 rows.');return;}setRaw(await f.text());setFile(f.name);}
 async function save(){
  if(!approved||preview.errors.length||!preview.updates.length)return;
  if(await saveMany(preview.updates)){setRaw('');setFile('');setConfirmed('');setMessage('Classroom entries saved in Academy OS. Existing attendance was retained; no data was sent to PoliSchool.');}
  else setMessage('Not saved. Check the error and refresh before retrying.');
 }
 return <section className="panel" aria-label="PoliSchool instructional exchange">
  <div className="sectionhead"><div><h2>PoliSchool instructional exchange</h2><p className="muted">Classroom attendance comes from PoliSchool; yard and road evidence comes from Academy OS.</p></div><span className="badge">File exchange · direct sync not connected</span></div>
  <details><summary>Import reviewed classroom attendance</summary>
   <p>Use a dated PoliSchool attendance export, matched to Academy OS student numbers and instructor emails. Convert it to the school-owned template below. This is not a native vendor format. Never use cumulative totals as daily entries or invent missing clock times.</p>
   <button type="button" onClick={()=>download('classroom-exchange-template.csv',exchangeCSV(classroomColumns,[]))}>Download classroom exchange template</button>
   <label>Normalized classroom CSV<input type="file" accept=".csv,text/csv" key={file?'selected':'empty'} onChange={e=>void load(e.target.files?.[0])}/></label>
   {file&&<p>{file}</p>}
   <label>Or paste normalized CSV<textarea value={raw} rows={5} onChange={e=>{setRaw(e.target.value);setConfirmed('');setMessage('');}} placeholder={classroomColumns.join(',')}/></label>
   <p>{preview.rows.length} new attendance entries · {preview.skipped.length} already recorded · {preview.errors.length} issues</p>
   {preview.errors.map((x,i)=><p key={i} className="error">{x}</p>)}{preview.skipped.map((x,i)=><p key={i} className="muted">{x}</p>)}
   {!!preview.rows.length&&<div className="tablewrap"><table><thead><tr><th>Student</th><th>Date</th><th>Attendance</th><th>Hours</th><th>Instructor</th><th>Source reference</th></tr></thead><tbody>{preview.rows.map(({student,session})=><tr key={session.id}><td>{student.name} · {student.studentNumber}</td><td>{session.date}</td><td>{session.attendance}</td><td>{session.hours}</td><td>{session.instructor}</td><td>{session.reconciliationSource}</td></tr>)}</tbody></table></div>}
   <label className="checkboxlabel"><input type="checkbox" checked={approved} onChange={e=>setConfirmed(e.target.checked?fingerprint:'')}/>I verified the original source, identities, dates, net hours, instructor and attendance. This imports actual classroom records only.</label>
   <button className="primary" type="button" disabled={busy||!approved||!!preview.errors.length||!preview.updates.length} onClick={()=>void save()}>Save verified classroom entries</button>
   {message&&<p role="status">{message}</p>}
  </details>
  <details><summary>Field training export and consolidated reports</summary>
   <p>Download a review package for the selected campus and date range. Send only to authorized school personnel. These exports are not an accepted PoliSchool import format; direct transmission requires vendor approval, identity mapping and a confirmed receipt.</p>
   <div className="formgrid"><label>From<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label><label>Through<input type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></label></div>
   {!data.valid?<p className="notice">Choose a valid date range of at most 93 days.</p>:<>
   <div className="closeout-metrics"><div><strong>{data.classroomCount}</strong><small>Classroom attendance entries ({data.importedClassroom} imported)</small></div><div><strong>{data.fieldCount}</strong><small>Yard / road attendance entries</small></div><div><strong>{data.turnCount}</strong><small>Completed operational yard turns</small></div><div><strong>{data.evaluationCount}</strong><small>Field evaluations · {data.handoffCount} instructor updates</small></div></div>
   {!!data.missingNumbers&&<p className="notice">{data.missingNumbers} students with attendance have no student number. Resolve identity mapping before vendor transfer.</p>}
   <div className="reportactions"><button type="button" onClick={()=>download('field-attendance-'+suffix,data.fieldsCSV)}>Download yard &amp; road attendance</button><button type="button" onClick={()=>download('field-instruction-evidence-'+suffix,data.evidenceCSV)}>Download maneuver records &amp; notes</button><button type="button" onClick={()=>download('consolidated-instruction-'+suffix,data.summaryCSV)}>Download combined student hours</button></div>
   <p className="muted">Only active attendance sessions contribute hours. Operational yard minutes and evaluations are separate evidence, not added to total training hours. Cumulative PoliSchool snapshots are excluded; reconcile missing dated classroom entries before treating the report as complete. Zero means no credited dated evidence in this range, not proof of absence.</p></>}
  </details>
 </section>;
}
