import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
// Do not print subprocess errors: query responses may contain protected data.
try {
 const raw=execFileSync('node',['node_modules/wrangler/bin/wrangler.js','d1','time-travel','info','ktws-academy-school','--json','--config','cloudflare/wrangler.jsonc'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 const result=JSON.parse(raw),bookmark=result.bookmark||result.result?.bookmark;
 if(typeof bookmark!=='string'||!bookmark.length)throw Error();
 mkdirSync('release-recovery',{recursive:true,mode:0o700});
 writeFileSync('release-recovery/checkpoint.json',JSON.stringify({at:new Date().toISOString(),bookmark,baseline:process.env.BASELINE_RELEASE||'b9a2cfb8c779f53fc286e3c51fc2b172f115fb0d',release:process.env.GITHUB_SHA,notice:'Time Travel retention is plan-dependent: at least 7 days. No restore test performed. Full restore overwrites later changes.'},null,2),{mode:0o600});
 console.log('D1 recovery checkpoint verified and saved before changes.');
} catch {console.error('D1 recovery checkpoint unavailable; stop before production changes.');process.exit(1);}
