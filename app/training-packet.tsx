import {useState} from 'react';
import {statements,type Sheet} from '../lib/training-statements';
import {attendanceWeek} from '../lib/attendance';
import {dutyGrid} from '../lib/duty-grid';
import type {RecordData as R} from '../lib/training';

export function PacketActions({create,name}:{create:()=>Sheet[];name:string}){
 const [message,say]=useState(''),[busy,lock]=useState(false);
 async function exportFile(print:boolean){
  const tab=print?window.open('about:blank','_blank'):null;
  lock(true);say('');
  try{
   if(print&&!tab)throw Error('Allow the print window or download the PDF.');
   if(tab)tab.opener=null;
   const sheets=create();
   if(!sheets.length)throw Error('No recorded training days for this selection.');
   const {packetPDF}=await import('../lib/packet-pdf');
   const bytes=await packetPDF(sheets);
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   if(tab){
    const frame=tab.document.createElement('iframe');
    frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none';
    frame.onload=()=>{try{frame.contentWindow?.print()}catch{say('Use Print in the opened PDF viewer.')}};
    frame.src=url;tab.document.body.append(frame);
   }else{
    const a=document.createElement('a');a.href=url;a.download=name+'.pdf';a.click();
   }
   setTimeout(()=>URL.revokeObjectURL(url),120000);
  }catch(e:any){tab?.close();say(e.message||'PDF could not be prepared.')}
  finally{lock(false)}
 }
 return <><button type="button" disabled={busy} onClick={()=>exportFile(true)}>Print {name==='capacity'?'forecast':'daily log'}</button>{' '}
 <button type="button" disabled={busy} onClick={()=>exportFile(false)}>Download PDF</button>{message&&<p role="alert">{message}</p>}</>;
}
export function TrainingPacket({students,records,day,bulk=false}:{students:R[];records:R[];day:string;bulk?:boolean}){
 const [mode,choose]=useState(bulk?'Week':'Day'),[start,from]=useState(day),[end,to]=useState(day);
 function create(){
  if(mode==='Blank'||mode==='Example')return [{title:mode==='Blank'?'Blank training log':'FICTIONAL EXAMPLE | NO TRAINING CREDIT',duty:mode==='Blank'?dutyGrid([],true):dutyGrid([{start:'08:00',end:'09:00',hours:1,attendance:'Present',phase:'Classroom',mode:'Instruction'}]),lines:mode==='Blank'?['Student / ID ______________________   Date ____________   Campus / cohort __________________',
   'Instructor _________________________  Vehicle ___________   Breaks ___________',...Array(12).fill('Start ______ End ______ Activity ___________________________ Hours ______ Notes ______________'),
   'Classroom _____ Pre-trip _____ Range _____ Road driving _____ Observation _____ Total _____']:
   ['Example Learner | Classroom 08:00-09:00 | 1 h | Driving 0 h | Illustrative only']}];
  if(mode==='Range'&&(!start||!end||end<start))throw Error('Choose a valid start and end date.');
  const week=attendanceWeek(day);
  if((mode==='Day'||mode==='Week')&&!week.length)throw Error('Choose a valid training date.');
  return statements(students,records,mode==='Day'?day:mode==='Week'?week[0]:mode==='Range'?start:'',mode==='Day'?day:mode==='Week'?week[6]:mode==='Range'?end:'');
 }
 return <details className="training-packet"><summary>{bulk?'Print cohort logs':'Print daily log & history'}</summary>
 <label>Log selection<select value={mode} onChange={e=>choose(e.target.value)}>{['Day','Week','Range','Full history','Blank','Example'].map(x=><option key={x}>{x}</option>)}</select></label>
 {mode==='Range'?<><label>From<input type="date" value={start} onChange={e=>from(e.target.value)}/></label><label>Through<input type="date" value={end} onChange={e=>to(e.target.value)}/></label></>:<p>{mode==='Day'?day:mode==='Week'?'Week of '+attendanceWeek(day)[0]:mode} · {students.length} selected</p>}
 <PacketActions create={create} name="training-log"/></details>;
}
