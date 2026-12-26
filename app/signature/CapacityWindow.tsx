import {useState} from 'react';
import {capacityWindow} from '../../lib/capacity-window';
import type {RecordData as R} from '../../lib/training';

export default function CapacityWindow(p:{date:string;role:string;records:R[];campus:R}){
 const [day,setDay]=useState(p.date),[start,setStart]=useState(''),[end,setEnd]=useState(''),[count,setCount]=useState('');
 const result=capacityWindow(p.records,p.role,p.campus.id,day,start,end,Number(count));
 return <details className="ent-panel"><summary>Project one-to-one training capacity</summary>
 <p>Choose a 15–120 minute window. The estimate uses approved shifts, availability, recorded credential holds, rotation coverage, existing bookings and ready vehicles.</p>
 <div className="ent-fields">
 <label>Training day<input type="date" min={p.date} value={day} onChange={e=>setDay(e.target.value)}/></label>
 <label>Start<input type="time" value={start} onChange={e=>setStart(e.target.value)}/></label>
 <label>End<input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label>
 <label>Students requested<input type="number" min="1" value={count} onChange={e=>setCount(e.target.value)}/></label>
 </div>
 <p role="status">{result&&day>=p.date?
 <>Projected upper bound of {result.slots} concurrent slots ({result.minutes} student-minutes). Available instructors {result.teachers} · Ready vehicles {result.vehicles} · Unfilled requests {result.shortfall}.</>:
 'Enter a current or future window and a whole student count.'}</p>
 <small>Confirm qualifications, breaks, vehicle suitability and individual schedules before committing. This estimate reserves no seats.</small>
 </details>;
}
