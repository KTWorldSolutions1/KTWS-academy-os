/** Do not tell users they signed out when the server could not revoke the session. */
export async function secureLogout(destination='/login'){
 try{
  const response=await fetch('/api/auth/logout',{method:'POST',cache:'no-store'});
  if(!response.ok)throw Error();
  location.replace(destination);
 }catch{alert('Sign-out could not be confirmed. Reconnect and try again before leaving this device.');}
}
