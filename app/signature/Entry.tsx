import {useState,type ReactNode} from 'react';
import logo from './mark.png';
import haul from './haul.jpg';
import './signature.css';
export default function Entry({children,activating}:{children:ReactNode;activating:boolean}){
 const [visible,setVisible]=useState(false);
 return <main className="sg sg-entry">
  <section className="sg-photo"><img src={haul} alt="Two tractor-trailers on a mountain highway"/><div><span className="sg-label">Lone Star Truck Driving Academy</span>
   <h1>Academy <em>OS</em></h1><p>Greensboro &nbsp; / &nbsp; Dallas &nbsp; / &nbsp; Mansfield</p></div></section>
  <section className="sg-access"><img width="176" height="63" src={logo} alt="Lone Star Truck Driving Academy"/>
   <div className="sg-auth"><div className="sg-label">Authorized access</div>{children}
   {!activating&&<><button type="button" className="sg-link" aria-expanded={visible} onClick={()=>setVisible(!visible)}>Forgot your password?</button>
   {visible&&<p role="status">Contact your campus office or school administrator for a single-use reset link. Open the full link within 30 minutes.</p>}</>}
   </div><small>Academy OS &nbsp; / &nbsp; Signature Edition &nbsp; · &nbsp; {location.hostname==='academy.ktworldsolutions.com'?'Production':'Local preview'}</small>
  </section></main>;
}
