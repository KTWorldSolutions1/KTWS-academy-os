import {zipSync,gunzipSync} from 'fflate';
import bundle from '../.resource-bundle.json';
import {resourceIds} from '../lib/resource-policy';
export async function resource(req:Request,role?:string){
 const url=new URL(req.url),name=url.pathname.slice('/api/resources/'.length);
 const headers=new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});
 if(req.method!=='GET')return new Response(null,{status:405,headers});
 if(!/^[a-z-]+\.(html|pdf|txt|json|zip)$/.test(name))return new Response(null,{status:404,headers});
 if(!role){
  headers.set('Location','/?resource='+name);
  return new Response(null,{status:303,headers});
 }
 const [id,ext]=name.split('.');
 if(!resourceIds(role).includes(id))return new Response('This document is unavailable for your role.',{status:403,headers});
 const get=(k:string)=>(bundle.files as Record<string,string>)[k];
 const unpack=(data:string)=>gunzipSync(Uint8Array.from(atob(data),x=>x.charCodeAt(0)));
 if(name==='package.zip'){
  const docs=Object.fromEntries(resourceIds(role).filter(k=>!['manual','executive','handoff','inventory'].includes(k)&&get(k+'.pdf')).map(k=>[k+'.pdf',unpack(get(k+'.pdf'))]));
  headers.set('Content-Type','application/zip');headers.set('Content-Disposition','attachment; filename="Academy-OS-employee-guides.zip"');
  return new Response(zipSync(docs,{level:0}),{headers});
 }
 const data=get(name);
 if(!data)return new Response(null,{status:404,headers});
 headers.set('Content-Type',({pdf:'application/pdf',html:'text/html; charset=utf-8',txt:'text/plain; charset=utf-8',json:'application/json',zip:'application/zip'} as Record<string,string>)[ext]);
 if(ext!=='html'&&!(ext==='pdf'&&url.searchParams.get('read')==='1'))headers.set('Content-Disposition','attachment; filename="Academy-OS-'+name+'"');
 return new Response(unpack(data),{headers});
}
