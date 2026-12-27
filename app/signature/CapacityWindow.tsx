import {useView} from './useView';
import {viewKey} from '../../lib/view-preference';
import {useMemo,useState} from 'react';
import {PacketActions} from '../training-packet';
import {capacitySeries,fieldDemand} from '../../lib/capacity-window';
import type {RecordData as R} from '../../lib/training';

export default function CapacityWindow(p:{account:string;date:string;role:string;records:R[];campus:R}){
 const [day,setDay]=useState(p.date),[start,setStart]=useState('07:00'),[end,setEnd]=useState('16:00'),[count,setCount]=useState('1'),[ratio,setRatio]=useState('0');
 const [days,span]=useState('7'),[weekdays,limit]=useState(false);
 const view=useView(viewKey(p.account,p.role,p.campus.id,'enrollment','capacity'),{show:['all','gaps'],columns:['all','compact'],sort:['day','worst']});
 const gaps=view.options.show==='gaps',resources=view.options.columns==='all',worst=view.options.sort==='worst';
 const report=useMemo(()=>day>=p.date&&ratio!==''&&Number.isInteger(+ratio)&&+ratio>=0&&+ratio<=2?capacitySeries(p.records,p.role,p.campus.id,day,start,end,Number(count),Number(days),weekdays):null,
 [p.records,p.role,p.campus.id,p.date,day,start,end,count,days,weekdays,ratio]);
 const visible=report?.projections.filter(r=>!gaps||r.shortfall)??[];
 if(worst)visible.sort((a,b)=>b.shortfall-a.shortfall);
 const round=(v:number)=>Number(v.toFixed(2));
 const demand=fieldDemand(p.records,p.campus.id,day,report?.projections.at(-1)?.day||day);
 const list=report?.projections||[];
 const truck=round(list.reduce((v,x)=>v+x.truckMinutes/60,0)),teachers=round(list.reduce((v,x)=>v+x.instructorMinutes/60,0));
 const available=list.reduce((v,x)=>v+x.minutes/60,0);
 const required=demand.yard+demand.road;
 let running=0;
 const finish=list.find(x=>{running+=x.minutes/60;return running>=required&&Math.min(running,demand.road)*Number(ratio)>=demand.observation});
 const [yardGoal,driveGoal,observeGoal]=demand.model||[0,0,0];
 const spare=Math.max(0,available-required);
 let seats=yardGoal&&driveGoal?Math.floor(spare/(yardGoal+driveGoal)):null;
 if(seats!==null&&observeGoal>driveGoal*Number(ratio)){
  seats=Math.min(seats,Math.max(0,Math.floor((demand.road*Number(ratio)-demand.observation)/(observeGoal-driveGoal*Number(ratio)))));
 }
 const detail=[
  p.campus.name+' | '+day+' | '+start+' to '+end+' | '+count+' simultaneous students',
  demand.active+' active | '+demand.returning+' returning with '+round(demand.additional)+' h already booked | '+demand.unknown+' plans unresolved',
  'Remaining field demand: range '+round(demand.yard)+' h, road/track '+round(demand.road)+' h, observation '+round(demand.observation)+' h.',
  truck+' free truck-hours | '+teachers+' free instructor-hours | '+round(available)+' paired vehicle-hours.',
  'First seven days: '+round(list.filter(x=>Date.parse(x.day)-Date.parse(day)<604800000).reduce((n,x)=>n+x.truckMinutes/60,0))+' truck-hours. Potential observer-hours: '+round(Math.min(available,demand.road)*Number(ratio))+'.',
  'Additional full field plans in this window: '+(seats===null?'select a single verified road and yard curriculum':seats+' maximum at '+yardGoal+' range, '+driveGoal+' driving and '+observeGoal+' observation hours per student. Check classroom capacity and calendar separately.'),
  'Peak simultaneous drivers: '+Math.max(0,...list.map(x=>x.peak))+'. Peak shortages: '+Math.max(0,...list.map(x=>x.missingTeachers))+' instructors, '+Math.max(0,...list.map(x=>x.missingVehicles))+' vehicles.',
  'Earliest field capacity coverage: '+(demand.unknown?'review plans':!required&&!demand.observation?'no recorded field gap':finish?.day||'extend window or add resources')+'.',
  'Review rotation order by documented hours remaining: '+(demand.queue.slice(0,8).map(x=>x.name+' ('+round(x.hours)+' h)').join(', ')||'no active field assignments'),
  'Projection only. Assumes one instructor per truck. Time and observers require individual approval. No training credit or enrollment guarantee.'
 ];
 const headers=['Date',...(resources?['Instructor h','Truck h']:[]),'Paired h','Gap h','Constraint'];
 const cells=visible.map(r=>[r.day,...(resources?[round(r.instructorMinutes/60),round(r.truckMinutes/60)]:[]),round(r.minutes/60),round(Math.max(0,r.requested-r.coveredMinutes)/60),r.constraint]);
 const csv=[['Campus ID','Start','End','Daily demand',...headers],...cells.map(row=>[p.campus.id,start,end,Number(count),...row])].map(row=>row.map(v=>'"'+String(v).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 return <details className="ent-panel capacity-series" open={typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('capacity')==='1'}><summary>Check training capacity</summary>
 <p>{p.campus.name} · Use a 15-minute to 16-hour window (quarter-hour increments above two hours) across up to 31 calendar days. Enter the number of students needing this block each day.</p>
 <div className="ent-fields">
 <label>Training day<input type="date" min={p.date} value={day} onChange={e=>setDay(e.target.value)}/></label>
 <label>Calendar days<input type="number" min="1" max="31" value={days} onChange={e=>span(e.target.value)}/></label>
 <label>Start<input type="time" value={start} onChange={e=>setStart(e.target.value)}/></label>
 <label>End<input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label>
 <label>Approved observers per road vehicle<input type="number" min="0" max="2" value={ratio} onChange={e=>setRatio(e.target.value)}/></label>
 <label>Students requested<input type="number" min="1" max="10000" value={count} onChange={e=>setCount(e.target.value)}/></label>
 </div>
 <label><input type="checkbox" checked={weekdays} onChange={e=>limit(e.target.checked)}/> Exclude weekends</label>
 {!report?<p role="status">Choose a current or future range containing a training day and enter a valid time window and whole student count.</p>:<>
 <div aria-live="polite">{detail.slice(1).map(x=><p key={x}>{x}</p>)}</div>
 <PacketActions name="capacity" create={()=>[{title:'Training capacity forecast',lines:[...detail,headers.join(' | '),...cells.map(row=>row.join(' | '))]}]}/>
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
