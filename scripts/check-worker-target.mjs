import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const target='ktws-academy-independent';
const host='academy.ktworldsolutions.com';
export function checkTarget(config,env){
 const bindsProduction=config.routes?.some(route=>(route.pattern||route)===host);
 if(!bindsProduction||config.name!==target||!config.d1_databases?.some(db=>db.binding==='DB'&&db.database_name==='ktws-academy-school')){
  throw Error('Production hostname, Worker or D1 target differs from the reviewed Academy release configuration.');
 }
 // Wrangler can substitute the integration project name for the configured Worker.
 // A different Worker has a separate secret namespace, even on the same account.
 const override=env.WRANGLER_CI_OVERRIDE_NAME;
 if(override!==undefined&&override!==target){
  throw Error('Worker name override conflicts with the Academy production domain. Refusing to deploy or migrate. Use the Academy OS production release workflow.');
 }
 if(env.WORKERS_CI||env.WORKERS_CI_BRANCH||env.WRANGLER_CI_MATCH_TAG){
  throw Error('This production configuration requires the Academy OS release workflow with its D1 checkpoint. Configure the separate Workers Builds integration for validation only.');
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  checkTarget(JSON.parse(readFileSync(new URL('../cloudflare/wrangler.jsonc',import.meta.url),'utf8')),process.env);
  console.log('Academy production target verified.');
 }catch(error){console.error(error.message);process.exitCode=1}
}
