/** Email only to the saved account address; do not return or log the activation token. */
export async function emailAccountInvite(config:{RESEND_API_KEY?:string;SCHOOL_EMAIL_FROM?:string},recipient:string,link:string){
 const headers={'Cache-Control':'no-store'};
 if(!config.RESEND_API_KEY||!config.SCHOOL_EMAIL_FROM)return Response.json({error:'School email service is not configured. No email was sent.'},{status:503,headers});
 try{
  const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+config.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:config.SCHOOL_EMAIL_FROM,to:[recipient],subject:'Your Lone Star Academy OS account invitation',text:'You have been invited to activate your Lone Star Truck Driving Academy OS account. Set your own password using this private, single-use link:\n\n'+link+'\n\nThe link expires in 30 minutes. Do not forward it. If you were not expecting this invitation, contact your school administrator.'}),signal:AbortSignal.timeout(12000)});
  if(!result.ok)return Response.json({error:'School email provider rejected the invitation. No delivery is confirmed.'},{status:502,headers});
  return Response.json({delivery:'Accepted',recipient,expiresMinutes:30},{headers});
 }catch{return Response.json({error:'School email delivery outcome is unknown. Check the recipient or provider before sending another invitation.'},{status:503,headers});}
}
