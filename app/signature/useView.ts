import {useState} from 'react';
import {readOptions} from '../../lib/view-preference';

// Parents key the workspace by identity, campus and topic.
export function useView<T extends Record<string,readonly string[]>>(key:string,schema:T){
 const [options,set]=useState(()=>{
  try{return readOptions(schema,key?localStorage.getItem(key):null)}
  catch{return readOptions(schema,null)}
 });
 const [message,say]=useState('');
 function save(clear=false){
  try{
   if(!key)throw Error();
   if(clear){localStorage.removeItem(key);set(readOptions(schema,null))}
   else localStorage.setItem(key,JSON.stringify(options));
   say(clear?'Default view restored.':'View saved on this device.');
  }catch{say('Unable to save preferences on this device.')}
 }
 function change(field:keyof T,value:string){
  if(schema[field].includes(value)){set(old=>({...old,[field]:value}));say('')}
 }
 return {options,change,save,message};
}
