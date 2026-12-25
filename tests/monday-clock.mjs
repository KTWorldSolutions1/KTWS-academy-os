// Only for the isolated browser rehearsal. Keep elapsed time for server timestamps.
if(process.env.NODE_ENV!=='test'||process.env.PUBLIC_ORIGIN!=='http://127.0.0.1:4177'||!process.env.ACADEMY_DATA_DIR?.includes('academy-browser-'))throw Error('Temporary browser fixture required');
const RealDate=Date;
const shift=RealDate.parse('2026-12-28T20:30:00Z')-RealDate.now();
globalThis.Date=class extends RealDate{
 constructor(...args){super(...(args.length?args:[RealDate.now()+shift]));}
 static now(){return RealDate.now()+shift;}
};
