import {createHash} from 'node:crypto';
import type {RecordData as R} from './training.ts';
export const outreachKinds=['outreach-events','outreach-responses','outreach-scans'];
export const outreachRoles=['Owner','Regional admin','Campus manager','Enrollment specialist','Admin assistant','Front desk'];
export const outreachManagers=['Owner','Regional admin','Campus manager'];
export const responses=['Interested','Accept','Decline','Tentative'] as const;
export type OutreachEvent={name:string;date:string;endDate:string;start:string;end:string;location:string;sourceUrl:string;description:string};
export const sources=[
 {name:'Greensboro Chamber of Commerce',url:'https://chamber.greensboro.org/events/',path:/^\/(events|calendar)\/Details\//i},
 {name:'Talent Career Fairs',url:'https://talentcareerfairs.com/events/',path:/^\/event\/.*greensboro/i},
 {name:'GuilfordWorks',url:'https://guilfordworks.org/',path:/^\/events\//i},
 {name:'StepUp Greensboro',url:'https://www.stepupgreensboro.org/event/job-readiness/',path:/^\/event\//i}
];
const day=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const time=(s:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const localDay=(at=new Date())=>at.toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const clean=(s:unknown,max:number)=>typeof s==='string'?s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
export function candidate(value:any):OutreachEvent|null{
 const name=clean(value?.name,180),location=clean(value?.location,300),description=clean(value?.description,800);
 const {date,endDate=date,start='',end='',sourceUrl}=value||{};
 let url:URL;try{url=new URL(sourceUrl);}catch{return null;}
 if(url.protocol!=='https:'||url.username||url.password||!name||!location||!day(date)||!day(endDate)||endDate<date||endDate>new Date(Date.parse(date)+31*86400000).toISOString().slice(0,10)||((start||end)&&(!time(start)||!time(end)||end<=start)))return null;
 return {name,date,endDate,start,end,location,sourceUrl:url.href,description};
}
export const eventId=(campus:string,e:OutreachEvent)=>'outreach:'+createHash('sha256').update(JSON.stringify([campus,e.date,e.name.toLowerCase().replace(/[^a-z0-9]/g,'')])).digest('hex').slice(0,48);
export const responseId=(campus:string,event:string,actor:string)=>'outreach-rsvp:'+createHash('sha256').update(JSON.stringify([campus,event,actor])).digest('hex').slice(0,48);
const parseDate=(v:any)=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(v))return null;if(v.length===10)return {date:v,time:''};if(!/T\d{2}:\d{2}/.test(v))return null;if(/[zZ]$|[+-]\d{2}:\d{2}$/.test(v)){const d=new Date(v);if(isNaN(+d))return null;return {date:localDay(d),time:d.toLocaleTimeString('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})};}return {date:v.slice(0,10),time:v.slice(11,16)};};
// Only explicitly structured dates AND local addresses qualify. Unstructured
// listings, virtual events, missing dates, cancellations and ambiguous locations
// are not silently converted into appointments.
export function extractOutreach(html:string,page:string,from:string,to:string):OutreachEvent[]{
 const out:OutreachEvent[]=[];
 function visit(v:any,depth=0){if(!v||typeof v!=='object'||depth>12)return;if(Array.isArray(v)){for(const q of v.slice(0,400))visit(q,depth+1);return;}
  if((Array.isArray(v['@type'])?v['@type']: [v['@type']]).some((t:any)=>typeof t==='string'&&/(?:^|\/)\w*Event$/.test(t))&&!/Cancelled|Postponed|Rescheduled/i.test(String(v.eventStatus||''))&&!/OnlineEventAttendanceMode/.test(String(v.eventAttendanceMode||''))){
   const l=v.location,a=l?.address,where=[l?.name,a?.streetAddress,a?.addressLocality,a?.addressRegion,a?.postalCode].filter(x=>typeof x==='string').join(', '),city=String(a?.addressLocality||'');
   if(/^(Greensboro|High Point|Jamestown|Summerfield|Browns Summit|Gibsonville|Pleasant Garden|Oak Ridge|Kernersville|Whitsett)$/i.test(city)&&/^(NC|North Carolina)$/i.test(String(a?.addressRegion||''))&&/career|job|workforce|community|outreach|network|recruit|business|resource|entrepreneur|nonprofit|education|career readiness/i.test(String(v.name||'')+' '+String(v.description||''))){
    const start=parseDate(v.startDate),end=parseDate(v.endDate);if(start&&end&&start.date>=from&&start.date<=to){const e=candidate({name:v.name,date:start.date,endDate:end.date,start:start.time,end:end.time,location:where,sourceUrl:page,description:'Discovered from organizer listing. Verify school participation and registration before attending.'});if(e)out.push(e);}
   }
  }
  for(const key of ['@graph','itemListElement','item','event','subEvent','mainEntity'])if(v[key])visit(v[key],depth+1);
 }
 for(const s of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{visit(JSON.parse(s[1]));}catch{}}
 return out;
}
export function eventLinks(html:string,source:typeof sources[number]){
 const links=new Set<string>();const base=new URL(source.url);
 for(const m of html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)){try{const u=new URL(m[1].replace(/&amp;/g,'&'),base);if(u.origin===base.origin&&source.path.test(u.pathname)){u.hash='';u.search='';links.add(u.href);}}catch{}}
 return [...links].slice(0,12);
}
async function page(url:string,fetcher:typeof fetch){
 const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(7000),headers:{Accept:'text/html','User-Agent':'AcademyOS-Outreach/1.0'}});
 if(!r.ok||!r.body||!r.headers.get('content-type')?.includes('text/html'))throw Error('Organizer page unavailable');
 const reader=r.body.getReader(),decoder=new TextDecoder();let html='',n=0;
 try{while(true){const v=await reader.read();if(v.done)break;n+=v.value.length;if(n>1_500_000)throw Error('Organizer page exceeds size limit');html+=decoder.decode(v.value,{stream:true});}return html+decoder.decode();}catch(e){await reader.cancel();throw e;}
}
export async function discoverOutreach(at=new Date(),fetcher:typeof fetch=fetch){
 const from=localDay(at),to=localDay(new Date(+at+90*86400000));const results:OutreachEvent[]=[],checks:{name:string;status:string;count:number}[]=[];
 for(const source of sources){let found:OutreachEvent[]=[],failures=0;
  try{const html=await page(source.url,fetcher);found.push(...extractOutreach(html,source.url,from,to));const links=eventLinks(html,source);
   // Limit outbound requests and avoid arbitrary links or external redirects.
   for(let i=0;i<links.length;i+=4){await Promise.all(links.slice(i,i+4).map(async url=>{try{found.push(...extractOutreach(await page(url,fetcher),url,from,to));}catch{failures++;}}));}
   checks.push({name:source.name,status:failures?'Partial retrieval':found.length?'Retrieved structured local events':'No qualifying structured events found',count:found.length});
  }catch{checks.push({name:source.name,status:'Retrieval failed',count:0});}
  results.push(...found);
 }
 return {results,checks};
}
// Verified public organizer listings on December 25, 2026. Internal candidates,
// not bookings or permission to exhibit. Their original dates remain immutable.
export const initialOutreach:OutreachEvent[]=[
 {name:'StepUp Greensboro — Job Readiness partnership opportunity',date:'2027-01-04',endDate:'2027-01-08',start:'08:30',end:'13:30',location:'603 N Elm St, Greensboro, NC',sourceUrl:'https://www.stepupgreensboro.org/event/job-readiness/',description:'Five-day participant training. Contact StepUp to request a school partnership or referral conversation; no staff registration assumed.'},
 {name:'Greensboro Career Fair',date:'2027-01-11',endDate:'2027-01-11',start:'09:30',end:'12:30',location:'DoubleTree by Hilton, 3030 W Gate City Blvd, Greensboro, NC',sourceUrl:'https://talentcareerfairs.com/event/greensboro-career-fair-2/',description:'Contact the organizer about school participation. Job seeker admission does not authorize recruiting or a booth.'},
 {name:'Entrepreneur Meetup hosted by LaunchNavigator',date:'2027-01-28',endDate:'2027-01-28',start:'17:30',end:'19:30',location:'transform GSO, 111 Lewis St, Greensboro, NC',sourceUrl:'https://chamber.greensboro.org/events/Details/entrepreneur-meetup-hosted-by-launchnavigator-2041781?sourceTypeId=Website',description:'Public networking; registration required. Confirm staff coverage and paid work before attending.'},
 {name:'LG Talks: Small Group Lunches with Local Leaders',date:'2027-01-28',endDate:'2027-01-28',start:'11:45',end:'13:00',location:'The Forge Greensboro, 219 W Lewis St, Greensboro, NC',sourceUrl:'https://chamber.greensboro.org/calendar/Details/lg-talks-small-group-lunches-with-local-leaders-2019329?sourceTypeId=Website',description:'Community partner networking opportunity. Confirm eligibility and registration before attendance.'}
];
// Each new record and its audit are written atomically, with a deterministic ID.
// An existing event or RSVP is never overwritten by discovery.
export async function writeOutreach(db:any,r:R,actor:string,at:string,prior=0){
 const revision=prior+1,snapshot=JSON.stringify({...r,revision});
 const batch=await db.batch([
 db.prepare("INSERT INTO records(id,owner,kind,payload,revision,updated) VALUES(?,'academy-owner',?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated=excluded.updated WHERE records.kind=excluded.kind AND records.owner='academy-owner' AND records.revision=?").bind(r.id,r.kind,snapshot,revision,at,prior),
 db.prepare("INSERT INTO audit(id,owner,record_id,action,at,payload,revision,actor,snapshot) SELECT ?,'academy-owner',?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM records WHERE id=? AND owner='academy-owner' AND revision=? AND payload=?) AND NOT EXISTS(SELECT 1 FROM audit WHERE owner='academy-owner' AND record_id=? AND revision=?)").bind(crypto.randomUUID(),r.id,prior?'Outreach response updated':'Outreach record created',at,JSON.stringify({kind:r.kind,campusId:r.campusId}),revision,actor,snapshot,r.id,revision,snapshot,r.id,revision)
 ]);return batch[0]?.meta?.changes===1;
}
export async function saveCandidate(db:any,campusId:string,e:OutreachEvent,actor:string,at:string){
 const clean=candidate(e);if(!clean)return false;const id=eventId(campusId,clean);
 const prior=await db.prepare("SELECT payload FROM records WHERE owner='academy-owner' AND kind='outreach-events' AND json_extract(payload,'$.campusId')=? AND json_extract(payload,'$.date')=?").bind(campusId,clean.date).all();
 const key=(v:string)=>{const u=new URL(v);return u.origin+u.pathname.replace(/\/$/,'');};
 if(prior.results.some((r:any)=>{try{return key(JSON.parse(r.payload).sourceUrl)===key(clean.sourceUrl)}catch{return false}}))return false;
 return writeOutreach(db,{...clean,id,kind:'outreach-events',campusId,status:'Proposed — confirm organizer'},actor,at);
}
export async function runOutreachDiscovery(db:any,at=new Date(),fetcher:typeof fetch=fetch){
 const today=localDay(at),rows=await db.prepare("SELECT id,payload FROM records WHERE owner='academy-owner' AND kind='campuses' AND json_extract(payload,'$.status')='Active'").all();
 const campuses=rows.results.filter((r:any)=>/^greensboro(?:[ ,]+(?:nc|north carolina))?$/i.test(String(JSON.parse(r.payload).name||'').trim()));
 if(!campuses.length)return;
 const pending=[];for(const c of campuses){const id='outreach-scan:'+c.id+':'+today;const prior=await db.prepare("SELECT id FROM records WHERE owner='academy-owner' AND id=?").bind(id).first();if(!prior)pending.push({campusId:c.id,id});}
 if(!pending.length)return;
 for(const c of pending)for(const e of initialOutreach.filter(e=>e.endDate>=today))await saveCandidate(db,c.campusId,e,'academy-outreach',at.toISOString());
 const {results,checks}=await discoverOutreach(at,fetcher);
 for(const c of pending){for(const e of results)await saveCandidate(db,c.campusId,e,'academy-outreach',at.toISOString());
 const campusId=c.campusId;
 await writeOutreach(db,{id:c.id,name:'Daily outreach discovery',kind:'outreach-scans',campusId,status:'Completed',date:today,checks},'academy-outreach',at.toISOString());}
}
