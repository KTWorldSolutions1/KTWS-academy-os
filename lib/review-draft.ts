const encoder=new TextEncoder();
async function draftKey(passphrase:string,salt:Uint8Array){
 if(passphrase.length<14)throw Error('Use 14 or more characters.');
 const source=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},source,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function draftId(scope:string){
 return 'academy-review-'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(scope)))).map(n=>n.toString(16).padStart(2,'0')).join('');
}
export async function protectDraft(scope:string,text:string,password:string){
 if(!text.trim()||text.length>500)throw Error('Invalid review notes');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const expires=Date.now()+86400000;
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(scope+expires)},await draftKey(password,salt),encoder.encode(text));
 return JSON.stringify({salt:[...salt],iv:[...iv],expires,bytes:Array.from(new Uint8Array(bytes))});
}
export async function readDraft(scope:string,stored:string,password:string){
 const {salt,iv,expires,bytes}=JSON.parse(stored);
 if(!Number.isFinite(expires)||expires<Date.now())throw Error('Expired draft');
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(iv),additionalData:encoder.encode(scope+expires)},await draftKey(password,new Uint8Array(salt)),new Uint8Array(bytes));
 return new TextDecoder().decode(data);
}
