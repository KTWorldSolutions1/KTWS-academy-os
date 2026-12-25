export const available=import.meta.env.VITE_SIGNATURE==='1'&&typeof location!=='undefined'&&
 ['localhost','127.0.0.1','[::1]','academy.ktworldsolutions.com'].includes(location.hostname);
export const signature=available&&!new URLSearchParams(location.search).has('classic');

// Explicit recovery links override the preference for this visit.
export function preferredWorkspace(email:string){
 if(!available)return false;
 const params=new URLSearchParams(location.search);
 if(params.has('classic')||params.get('signature')==='1')return signature;
 try{return localStorage.getItem('academy-workspace:'+email.toLowerCase())!=='classic'}
 catch{return false}
}
export function switchWorkspace(email:string,next:'classic'|'signature'){
 try{localStorage.setItem('academy-workspace:'+email.toLowerCase(),next)}catch{}
 location.assign('/?'+next+'=1');
}
