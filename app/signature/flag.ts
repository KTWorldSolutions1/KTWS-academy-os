function enabled(){
 if(import.meta.env.VITE_SIGNATURE!=='1'||typeof location==='undefined'||
  !['localhost','127.0.0.1','[::1]','academy.ktworldsolutions.com'].includes(location.hostname))return false;
 const params=new URLSearchParams(location.search);
 try{
  if(params.has('classic'))sessionStorage.setItem('academy-classic','1');
  else if(params.get('signature')==='1')sessionStorage.removeItem('academy-classic');
  return !sessionStorage.getItem('academy-classic');
 }catch{return false}
}
export const signature=enabled();
