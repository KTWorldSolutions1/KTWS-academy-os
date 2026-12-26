import {rulePreview,conditions,observations,qualitySummary,triggers} from '../../lib/department-controls';
import type {RecordData as R} from '../../lib/training';

export function ControlEditor({item,rows,change,campus,day}:{campus:string;day:string;item:R;rows:R[];change:(name:string,value:any)=>void}){
 function select(label:string,key:string,values:string[],locked=false){
  return <label>{label}<select disabled={locked} value={item[key]||''} onChange={e=>change(key,e.target.value)}><option value="">Choose</option>{values.map(v=><option key={v}>{v}</option>)}</select></label>;
 }
 if(item.workType==='Workflow rule'){
 const preview=rulePreview(item,rows,campus,day);
 return <>
 {select('Trigger record','trigger',triggers)}
 {select('Condition','condition',conditions)}
 {select('Review task priority','priority',['Normal','High'])}
 <p>Choose a manager and use the due date as the start date. Open saves a draft. In review enables scheduled checks every 15 minutes. Cancelled disables future checks. Each matching source revision creates one internal review task.</p>
 {preview&&<section className="flow-preview" aria-label="Workflow preview">
 <h4>Rule preview · {day}</h4>
 <ol><li>{item.trigger||'Choose a record'}</li><li>{item.condition||'Choose a condition'}</li><li>{item.priority||'Choose priority'} · Internal task</li></ol>
 <p role="status">{preview.issue||<>If enabled today, {preview.matches.length} visible records match before duplicate checks. {item.due>day?'Scheduled to start '+item.due+'.':''} No tasks created by preview.</>}</p>
 {preview.matches.length>0&&<details><summary>Inspect matches</summary>{preview.matches.map(row=><p key={row.id}>{row.name} · {row.status} · {row.due||'No deadline'}</p>)}</details>}
 </section>}</>;
 }
 if(item.workType!=='Quality review')return null;
 const candidates=rows.filter(x=>observations[item.category]?.includes(x.kind)&&(x.kind==='staff'?x.campusIds?.includes(item.campusId):x.campusId===item.campusId));
 return <>
 {select('Evaluation','category',Object.keys(observations),!!item.revision)}
 <label>Evidence record<select disabled={!!item.revision} value={item.evidenceId||''} onChange={e=>change('evidenceId',e.target.value)}><option value="">Choose</option>{candidates.map(r=><option key={r.id} value={r.id}>{r.name} · {r.date||r.status}</option>)}</select></label>
 <label>Score (1–5)<input type="number" min="1" max="5" value={item.score??''} onChange={e=>change('score',e.target.valueAsNumber)}/></label>
 <label>Corrective action<textarea maxLength={1500} value={item.remediation||''} onChange={e=>change('remediation',e.target.value)}/></label>
 <label>Closure outcome<textarea maxLength={2000} value={item.outcome||''} onChange={e=>change('outcome',e.target.value)}/></label>
 <p>Record observed evidence in the notes. For survey reviews, summarize an actual response without identifying the respondent.</p>
 </>;
}

export function Controls({rows,campus,open,create}:{rows:R[];campus:string;open:(r:R)=>void;create:(t:string)=>void}){
 const summary=qualitySummary(rows,campus);
 const rules=rows.filter(r=>r.campusId===campus&&r.kind==='enterprise-work'&&r.workType==='Workflow rule');
 return <section className="ent-panel"><div className="ent-row"><h3>Quality assurance</h3><button onClick={()=>create('Quality review')}>New evaluation</button></div>
 <p>{summary.count} completed · {summary.mean===null?'No scored reviews':summary.mean.toFixed(2)+' / 5 average'} · {summary.corrective} open corrective actions</p>
 <div className="ent-row"><h3>Academy Flow</h3><button onClick={()=>create('Workflow rule')}>Build review rule</button></div>
 {rules.map(r=>{
  const tasks=rows.filter(t=>t.campusId===campus&&t.kind==='tasks'&&t.flowRule===r.id);
  const reviewer=rows.find(x=>x.kind==='staff'&&x.id===r.assignedTo&&x.status==='Active'&&x.campusIds?.includes(campus)&&['Campus manager','Regional admin'].includes(x.accessRole));
  return <details key={r.id}><summary>{r.name} · {r.status==='In review'?reviewer?'Enabled':'Blocked · reassign reviewer':r.status} · {tasks.length} tasks</summary>
  <button onClick={()=>open(r)}>Edit rule</button>
  {tasks.map(t=>{
   const source=rows.find(x=>x.id===t.flowSource&&x.campusId===campus&&x.kind==='enterprise-work');
   return <p key={t.id}>{t.createdAt} · {t.status} {source&&<span>· {source.workType} · {source.name}</span>}</p>;
  })}</details>;
 })}
 </section>;
}
