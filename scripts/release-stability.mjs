import {setTimeout as delay} from 'node:timers/promises';

export class VersionMismatch extends Error {}

// Retry only mixed release identities and outdated HTML. An access-control,
// file-integrity or network failure is always fatal.
export async function requireStableRelease(check,pause=delay,report=console.warn){
 let consecutive=0;
 for(let attempt=1;attempt<=10;attempt++){
  try{
   await check();
   if(++consecutive===2)return;
  }catch(error){
   if(!(error instanceof VersionMismatch))throw error;
   report('Release mismatch on attempt '+attempt+' · '+error.message);
   consecutive=0;
  }
  if(attempt<10)await pause(10000);
 }
 throw new Error('Two consecutive release checks did not match the reviewed build.');
}
