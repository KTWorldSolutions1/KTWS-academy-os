import {useEffect,useState} from 'react';
import {dollar,PAYMENT_ROLES} from '../lib/student-payments';
import {tuitionTotals,type Account} from '../lib/cohort-tuition';
import type {RecordData as R} from '../lib/training';

type Snapshot={accounts:Account[];funding:boolean};
export function useTuition(role:string,records:R[],enabled:boolean){
 const allowed=enabled&&PAYMENT_ROLES.includes(role as any);
 const [state,setState]=useState<{role:string;data?:Snapshot;error?:boolean}>();
 const [attempt,retry]=useState(0);
 // A parent re-render can rebuild the array. Only changed records should trigger a new read.
 const key=records.filter(s=>['students','sponsorships','classes'].includes(s.kind)).map(s=>[s.id,s.campusId,s.revision].join(':')).join('|');
 useEffect(()=>{
  if(!allowed){setState(undefined);return}
  let current:AbortController|undefined;
  async function reload(){
   current?.abort();
   const controller=current=new AbortController();
   try{
    const response=await fetch('/api/billing?purpose=cohort-tuition',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Array.isArray(data.accounts))throw Error();
    if(!controller.signal.aborted)setState({role,data});
   }catch{if(!controller.signal.aborted)setState({role,error:true})}
  }
  setState(undefined);
  reload();
  const refresh=()=>{if(!document.hidden)reload()};
  window.addEventListener('focus',refresh);
  const timer=setInterval(refresh,30000);
  return ()=>{current?.abort();clearInterval(timer);window.removeEventListener('focus',refresh)};
 },[allowed,role,key,attempt]);
 return {allowed,state:state?.role===role?state:undefined,retry:()=>retry(n=>n+1)};
}
export function TuitionSummary({ledger,students}:{ledger:ReturnType<typeof useTuition>;students:R[]}){
 if(!ledger.allowed)return null;
 const data=ledger.state?.data;
 if(!ledger.state)return <p>Loading tuition…</p>;
 const total=data&&tuitionTotals(students,data.accounts);
 if(!total)return <p role="alert">Tuition unavailable. <button type="button" onClick={ledger.retry}>Retry</button></p>;
 return <div className="tuition-summary">
  <div>Assessed tuition <b>{dollar(total.assessed)}</b></div>
  <div>Payments received (net) <b>{dollar(total.received)}</b></div>
  {total.historical>0&&<div>Historical settlement credit <b>{dollar(total.historical)}</b></div>}
  <div>Outstanding tuition <b>{dollar(total.outstanding)}</b></div>
  {data.funding&&<><div>Confirmed sponsor funding <b>{dollar(total.confirmed)}</b></div>
   <div>Pending sponsor funding <b>{dollar(total.pending)}</b></div>
   {!!total.review&&<small>Review {total.review} sponsorship authorization(s).</small>}</>}
  {!!total.missing&&<small>Missing tuition charges for {total.missing} student(s). Review in Student Payments.</small>}
 </div>;
}
