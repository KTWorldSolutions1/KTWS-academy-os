import {useView} from './useView';
import {viewKey} from '../../lib/view-preference';
import {useMemo,useState} from 'react';
import {capacitySeries} from '../../lib/capacity-window';
import type {RecordData as R} from '../../lib/training';

export default function CapacityWindow(p:{account:string;date:string;role:string;records:R[];campus:R}){
 const [day,setDay]=useState(p.date),[start,setStart]=useState(''),[end,setEnd]=useState(''),[count,setCount]=useState('');
 const [days,span]=useState('1'),[weekdays,limit]=useState(false);
 const view=useView(viewKey(p.account,p.role,p.campus.id,'enrollment','capacity'),{show:['all','gaps'],columns:['all','compact'],sort:['day','worst']});
 const gaps=view.options.show==='gaps',resources=view.options.columns==='all',worst=view.options.sort==='worst';
 const report=useMemo(()=>day>=p.date?capacitySeries(p.records,p.role,p.campus.id,day,start,end,Number(count),Number(days),weekdays):null,
 [p.records,p.role,p.campus.id,p.date,day,start,end,count,days,weekdays]);
 const visible=report?.projections.filter(r=>!gaps||r.shortfall)??[];
 if(worst)visible.sort((a,b)=>b.shortfall-a.shortfall);
 const headers=['Date',...(resources?['Instructors','Vehicles']:[]),'Slots','Unfilled','Constraint'];
 const cells=visible.map(r=>[r.day,...(resources?[r.teachers,r.vehicles]:[]),r.slots,r.shortfall,r.constraint]);
 const csv=[['Campus ID','Start','End','Daily demand',...headers],...cells.map(row=>[p.campus.id,start,end,Number(count),...row])].map(row=>row.map(v=>'"'+String(v).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 return <details className="ent-panel capacity-series"><summary>Project one-to-one training capacity</summary>
 <p>{p.campus.name} · Repeat a 15–120 minute window across up to 31 calendar days. Enter the number of students needing this block each day.</p>
 <div className="ent-fields">
 <label>Training day<input type="date" min={p.date} value={day} onChange={e=>setDay(e.target.value)}/></label>
 <label>Calendar days<input type="number" min="1" max="31" value={days} onChange={e=>span(e.target.value)}/></label>
 <label>Start<input type="time" value={start} onChange={e=>setStart(e.target.value)}/></label>
 <label>End<input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label>
 <label>Students requested<input type="number" min="1" max="10000" value={count} onChange={e=>setCount(e.target.value)}/></label>
 </div>
 <label><input type="checkbox" checked={weekdays} onChange={e=>limit(e.target.checked)}/> Exclude weekends</label>
 {!report?<p role="status">Choose a current or future range containing a training day and enter a valid time window and whole student count.</p>:<>
 <p role="status">Forecast across {report.projections.length} days · {report.coveredMinutes} of {report.requestedMinutes} requested student-minutes could fit. Gap of {report.gapMinutes} student-minutes.</p>
 <div className="capacity-tools">
 <label><input type="checkbox" checked={gaps} onChange={e=>view.change('show',e.target.checked?'gaps':'all')}/> Shortfalls only</label>
 <label><input type="checkbox" checked={resources} onChange={e=>view.change('columns',e.target.checked?'all':'compact')}/> Resource columns</label>
 <label><input type="checkbox" checked={worst} onChange={e=>view.change('sort',e.target.checked?'worst':'day')}/> Largest gap first</label>
 <button type="button" onClick={()=>view.save()}>Save report layout</button>
 <button type="button" onClick={()=>view.save(true)}>Reset layout</button>
 <span role="status">{view.message}</span>
 {cells.length>0&&<a download={'capacity-forecast-'+day+'.csv'} href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}>Export visible forecast</a>}
 </div>
 {cells.length?<div className="capacity-scroll" tabIndex={0} role="region" aria-label="Daily capacity forecast"><table><thead><tr>{headers.map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
 <tbody>{cells.map(row=><tr key={row[0]}>{row.map((v,i)=><td key={headers[i]}>{v}</td>)}</tr>)}</tbody></table></div>:<p>No shortfalls in this range.</p>}
 </>}
 <small>Upper bound using approved shifts, recorded holds, rotations, bookings and ready vehicles. Confirm breaks, individual schedules, qualifications and vehicle suitability. No seats reserved or training credited.</small>
 </details>;
}
