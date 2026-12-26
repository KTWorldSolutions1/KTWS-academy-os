import {signedJwt} from './fmcsa-tpr-webservice.ts';
export const providerKeys={
 resend:['RESEND_API_KEY','SCHOOL_EMAIL_FROM'],
 twilio:['TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_FROM_NUMBER'],
 'fmcsa-tpr':['TPR_CREDENTIAL_ID','TPR_PRIVATE_KEY']
};
export type Service=keyof typeof providerKeys;
export function connectionState(service:Service,env:Record<string,string>){
 const required=providerKeys[service];
 const missing=required.filter(k=>!env[k]?.trim());
 return {missing,state:missing.length===required.length?'Disconnected':missing.length?'Blocked':'Configured'};
}
export async function probe(service:Service,env:Record<string,string>,request=fetch){
 const base=connectionState(service,env);
 if(base.missing.length)return {...base,detail:'Add missing Worker secrets and refresh.'};
 const blocked=(detail:string)=>({state:'Blocked',detail});
 if(service==='fmcsa-tpr'){
  try{await signedJwt(env.TPR_CREDENTIAL_ID,env.TPR_PRIVATE_KEY)}
  catch{return blocked('Local signing failed. Verify the dedicated credential and PKCS8 key.')}
  return {state:env.TPR_TEST_ACCEPTED==='true'&&env.TPR_WEB_SERVICE_ENABLED==='true'?'Configured':'Blocked',detail:'Local signing passed. Federal connectivity remains unverified. Submission requires authorization, accepted testing and evidence.'};
 }
 try{
  const sms=service==='twilio',sid=env.TWILIO_ACCOUNT_SID;
  if(sms&&(!/^AC[a-f0-9]{32}$/i.test(sid)||!/^\+[1-9]\d{7,14}$/.test(env.TWILIO_FROM_NUMBER)))return blocked('Check account SID and sender number in international format.');
  const domain=env.SCHOOL_EMAIL_FROM?.split('@').pop()?.replace(/>$/,'').toLowerCase();
  if(!sms&&(!domain||!env.SCHOOL_EMAIL_FROM.includes('@')))return blocked('Check the sender address.');
  const url=sms?'https://api.twilio.com/2010-04-01/Accounts/'+sid+'/IncomingPhoneNumbers.json?PhoneNumber='+encodeURIComponent(env.TWILIO_FROM_NUMBER):'https://api.resend.com/domains?limit=100';
  const authorization=sms?'Basic '+btoa(sid+':'+env.TWILIO_AUTH_TOKEN):'Bearer '+env.RESEND_API_KEY;
  const res=await request(url,{headers:{Authorization:authorization},redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!res.ok)return blocked('Read-only verification returned HTTP '+res.status+'. A send-only key may lack read access. Do not broaden permissions solely for this check.');
  const body=await res.json() as any;
  const match=sms?body.incoming_phone_numbers?.some((x:any)=>x.phone_number===env.TWILIO_FROM_NUMBER&&x.capabilities?.sms===true):body.data?.some((x:any)=>x.name?.toLowerCase()===domain&&x.status==='verified');
  return match?{state:'Operational',detail:'Provider API and sender verified. No delivery attempted.'}:blocked('Sender was not verified in the returned provider inventory.');
 }catch{return blocked('Read-only check failed or timed out. Retry after checking provider availability.')}
}
