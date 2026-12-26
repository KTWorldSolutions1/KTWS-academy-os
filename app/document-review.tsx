import {useRef,useState} from 'react';
import {reviewDocument} from '../lib/document-review';
export default function DocumentReview({category}:{category:string}){
 const input=useRef<HTMLTextAreaElement>(null);
 const [message,say]=useState(''),[text,change]=useState('');
 const result=reviewDocument(text,category,new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}));
 async function scan(){
  const file=input.current?.form?.querySelector<HTMLInputElement>('input[type=file]')?.files?.[0];
  change('');say('');
  if(!file||file.size>10000000)return say('Select an image or text file up to 10 MB first.');
  try{
   let content='';
   if(file.type==='text/plain')content=await file.text();
   else if(['image/png','image/jpeg'].includes(file.type)&&(window as any).TextDetector){
    const bitmap=await createImageBitmap(file);
    try{content=(await new (window as any).TextDetector().detect(bitmap)).map((x:any)=>x.rawValue).join(' ')}finally{bitmap.close()}
   }else return say('On-device recognition is unavailable for this file or browser. Review the original and enter the heading and expiry manually.');
   if(!content.trim())return say('No text recognized. Review manually.');
   change(content.slice(0,50000));say('Check the extracted suggestions against the document.');
  }catch{say('Local recognition failed. Review manually.')}
 }
 return <details><summary>Local classification and expiration review</summary>
 <p>Suggestions only. Text stays in this tab and does not certify a document. Verify the selected file before upload.</p>
 <button type="button" onClick={scan}>Inspect selected file locally</button>
 <label>Or enter document heading and expiration text without identifiers<textarea ref={input} maxLength={1000} onChange={e=>{change(e.target.value);say('')}}/></label>
 <p role="status">{message}</p>
 {!!text&&<p>Possible category · {result.categories.join(', ')||'Unknown'} · {result.expiry||'No clear expiration date'} {result.expired&&'· Expired'} {result.discrepancy&&'· Selected category differs. Review required.'}</p>}</details>;
}
