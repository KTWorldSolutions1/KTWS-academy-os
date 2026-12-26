// Store only enumerated display options. Never cache queries, records or access decisions.
export function viewKey(account:string,role:string,campus:string,section:string,topic:string){
 return account&&campus&&role?'academy-view:'+JSON.stringify([account.toLowerCase(),role,campus,section,topic]):'';
}
export function readOptions<T extends Record<string,readonly string[]>>(schema:T,raw:string|null){
 let parsed:unknown;
 try{parsed=JSON.parse(raw||'null')}catch{}
 return Object.fromEntries(Object.entries(schema).map(([key,allowed])=>{
  const value=(parsed as any)?.[key];
  return [key,allowed.includes(value)?value:allowed[0]];
 })) as Record<keyof T,string>;
}
