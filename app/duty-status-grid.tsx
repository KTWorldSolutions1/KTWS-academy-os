import {dutyDuration,dutyLabels,dutyTransitions,type DutyGrid,type DutySpan} from '../lib/duty-grid';
export default function DutyStatusGrid({grid,planned=[],student,date,campus,vehicle}:{grid:DutyGrid;planned?:DutySpan[];student:string;date:string;campus:string;vehicle:string}){
 const left=154,step=30,top=34,laneHeight=28,right=left+24*step;
 const x=(m:number)=>left+m*step/60,y=(lane:number)=>top+(lane+.5)*laneHeight;
 const trace=(spans:DutySpan[],schedule=false)=><g className={schedule?'duty-grid-plan':'duty-grid-recorded'}>
  {spans.map((s,i)=><line key={i} x1={x(s.start)} x2={x(s.end)} y1={y(s.lane)} y2={y(s.lane)}/>)}
  {dutyTransitions(spans).map((s,i)=><line key={'t'+i} x1={x(s.minute)} x2={x(s.minute)} y1={y(s.from)} y2={y(s.to)}/>)}
 </g>;
 return <section className="duty-grid-section">
  <div className="duty-paper-header"><div><h4>DRIVER'S DAILY LOG</h4><small>One calendar day · 24 hours · School training record</small></div><strong>{date}</strong></div>
 <div className="duty-paper-fields"><div><span>Driver / Student</span><b>{student}</b></div><div><span>School / Campus</span><b>{campus}</b></div><div><span>Vehicle number(s)</span><b>{vehicle||'Not recorded'}</b></div><div><span>Total miles driving today</span><b>Not recorded</b></div></div>
  <div className="duty-grid-scroll"><svg className="duty-grid-svg" viewBox="0 0 951 211" role="img" aria-label={"Recorded duty-status graph. "+dutyLabels.map((s,i)=>s+' '+dutyDuration(grid.minutes[i])).join('; ')+'. Unrecorded '+dutyDuration(grid.unknown)}>
   <rect x={left} y={top} width={24*step} height={4*laneHeight} fill="none" className="duty-grid-rule"/>
   {Array.from({length:25},(_,i)=><g key={i}><text x={x(i*60)} y={25} textAnchor="middle">{i===0||i===24?'Midnight':i===12?'Noon':i%12}</text><line className="duty-grid-rule" x1={x(i*60)} x2={x(i*60)} y1={top} y2={top+4*laneHeight}/></g>)}
   {Array.from({length:4},(_,lane)=><g key={lane}><text x={6} y={y(lane)+4}>{lane+1}. {dutyLabels[lane]}</text><text x={right+12} y={y(lane)+4}>{dutyDuration(grid.minutes[lane])}</text><line className="duty-grid-rule" x1={left} x2={right} y1={top+laneHeight*lane} y2={top+laneHeight*lane}/>{Array.from({length:96},(_,i)=>i%4!==0&&<line key={i} className="duty-grid-tick" x1={x(i*15)} x2={x(i*15)} y1={top+lane*laneHeight} y2={top+lane*laneHeight+(i%2===0?9:5)}/>)}</g>)}
   <rect x={right} y={top} width={74} height={4*laneHeight} className="duty-grid-rule" fill="none"/>
   {Array.from({length:3},(_,i)=><line key={'total'+i} x1={right} x2={right+74} y1={top+(i+1)*laneHeight} y2={top+(i+1)*laneHeight} className="duty-grid-rule"/>)}
   <text x={right+37} y={25} textAnchor="middle">Total H:MM</text>
   <text x={6} y={174}>Remarks</text>
   <rect x={left} y={155} width={24*step} height={27} fill="none" className="duty-grid-rule"/>
   {Array.from({length:97},(_,i)=><line key={'remark'+i} x1={x(i*15)} x2={x(i*15)} y1={155} y2={i%4===0?182:i%2===0?164:160} className="duty-grid-tick"/>)}
   <text x={left} y={202}>Campus local time · midnight to midnight</text>
   {trace(grid.spans)}
  </svg></div>
  <div className="duty-paper-footer"><span>Student signature ___________________________</span><span>Instructor verification _________________________</span></div>
  <p className="muted">Recorded status: {dutyDuration(1440-grid.unknown)} · Unrecorded or unclassified: {dutyDuration(grid.unknown)}. Blank periods are not assumed off duty. {grid.issues>0?'Some training intervals lack exact duty-status detail, contain unsited breaks or overlap; review the activity records below.':''}</p>
  {planned.length>0&&<details className="duty-grid-plan-details"><summary>Planned schedule (not recorded duty)</summary><div className="duty-grid-scroll"><svg className="duty-grid-svg" viewBox="0 0 951 161" role="img" aria-label="Planned duty and lunch schedule only">
   {Array.from({length:25},(_,i)=><g key={i}><text x={x(i*60)} y={25} textAnchor="middle">{i===0||i===24?'Midnight':i===12?'Noon':i%12}</text><line className="duty-grid-rule" x1={x(i*60)} x2={x(i*60)} y1={top} y2={top+4*laneHeight}/></g>)}
   {dutyLabels.map((label,lane)=><g key={label}><text x={6} y={y(lane)+4}>{label}</text><line className="duty-grid-rule" x1={left} x2={right} y1={top+laneHeight*lane} y2={top+laneHeight*lane}/></g>)}<line className="duty-grid-rule" x1={left} x2={right} y1={top+4*laneHeight} y2={top+4*laneHeight}/>
   {trace(planned,true)}
  </svg></div><small>Dashed lines are scheduled duty and lunch only; no hours are awarded.</small></details>}
 </section>;
}
