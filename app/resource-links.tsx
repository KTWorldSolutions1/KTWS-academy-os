import {resourceIds,resources,single,pdfOnly} from '../lib/resource-policy';
export default function ResourceLinks({role}:{role:string}){
 return <details id="employee-resources" open={new URLSearchParams(globalThis.location?.search).get('guide')==='resources'}>
 <summary>{role==='Student'?'Student onboarding and PDF':'Employee Resource Center'}</summary>
 <p>Use your individual login. Start with your daily responsibilities. Open a guide to read it or download a printable copy. Keep downloads private.</p>
 {resourceIds(role).map(id=>{
 const url='/api/resources/'+id+'.';
 return <p key={id}><strong>{resources[id]}</strong><br/>
 {!single[id]&&<a href={url+(pdfOnly.includes(id)?'pdf?read=1':'html')} target="_blank" rel="noopener">Read {resources[id]}</a>}
 {' '}<a href={url+(single[id]||'pdf')}>Download {(single[id]||'pdf').toUpperCase()}</a></p>
 })}
 {role!=='Student'&&<p>For the complete directory, daily tasks, walkthroughs and frequently asked questions, <a href="/?guide=directory">open the directory</a>. For access help, contact your manager or the owner.</p>}
 </details>
}
