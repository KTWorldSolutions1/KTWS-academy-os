import {useState} from 'react';
import type {RecordData as R} from '../../lib/training';

export default function ResearchEvent({item,day,calendar}:{item:R;day:string;calendar:()=>void}){
 const [busy,setBusy]=useState(false),[message,say]=useState('');
 async function add(form:HTMLFormElement){
  const fields=Object.fromEntries(new FormData(form));
  setBusy(true);
  try{
   const response=await fetch('/api/outreach?campusId='+encodeURIComponent(item.campusId),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'research',id:item.id,revision:item.revision,...fields})});
   const result=await response.json();
   say(response.ok?'Saved to the outreach calendar for staff responses. No registration sent.':result.error||'Unable to add the event.');
  }catch{say('Calendar unavailable. Check the calendar before retrying.')}finally{setBusy(false)}
 }
 return <details><summary>Schedule reviewed opportunity</summary>
 <form className="ent-fields" onSubmit={e=>{e.preventDefault();void add(e.currentTarget)}}>
 <label>Event date<input required name="date" type="date" min={day}/></label>
 <label>Location<input required name="location" maxLength={300}/></label>
 <label>Start<input name="start" type="time"/></label><label>End<input name="end" type="time"/></label>
 <label><input required type="checkbox" name="verified" value="yes"/>I verified the organizer, date and location against the <a href={item.sourceUrl} rel="noopener noreferrer" target="_blank">source</a>.</label>
 <button disabled={busy}>Add to school calendar</button></form>
 <p role="status">{message}</p><button onClick={calendar}>Open calendar</button></details>;
}
