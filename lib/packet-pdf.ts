import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import type {Sheet} from './training-statements.ts';
import {dutyDuration,dutyLabels,dutyTimeline,timelineTransitions,type TimelineSource} from './duty-grid.ts';
export async function packetPDF(sheets:Sheet[]){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const supported=new Set(font.getCharacterSet());
 const blue=rgb(.02,.22,.39),ink=rgb(.08,.14,.21);
 for(const sheet of sheets){
  let page:any,y=0;
  const draw=(v:string,x:number,top:number,size=10,strong=false)=>page.drawText(v,{x,y:top,font:strong?bold:font,size,color:strong?blue:ink});
  const rule=(x:number,a:number,end:number,b:number,w=.4)=>page.drawLine({start:{x,y:a},end:{x:end,y:b},thickness:w,color:blue});
  const add=()=>{
   page=doc.addPage([612,792]);
   draw('LONE STAR TRUCK DRIVING ACADEMY',36,752,13,true);
   draw(sheet.title,36,726,14,true);rule(36,714,576,714,1);
   draw((sheet.duty?'School training log | Not a certified FMCSA record or ELD':'Instructional record only')+' | Page '+doc.getPageCount(),36,23,9);
   y=690;
  };
  add();
  const graph=()=>{
   const grid=sheet.duty!;if(y<285)add();y-=8;
   const left=146,width=396,right=left+width,step=width/24,top=y-32,h=19,black=rgb(0,0,0);
   const label=(v:string,x:number,yy:number,size=8,strong=false)=>page.drawText(v,{x,y:yy,size,font:strong?bold:font,color:black});
   const line=(x:number,a:number,end:number,b:number,w=.5)=>page.drawLine({start:{x,y:a},end:{x:end,y:b},thickness:w,color:black});
   const gx=(minute:number)=>left+minute*step/60,gy=(lane:number)=>lane===-1?top-4*h-15:top-(lane+.5)*h;
   label("DRIVER'S DAILY LOG | ONE CALENDAR DAY (24 HOURS)",36,y,11,true);
   for(let i=0;i<=24;i++){const hour=i===0||i===24?'12A':i===12?'12P':String(i%12);label(hour,gx(i*60)-font.widthOfTextAtSize(hour,7)/2,top+5,7);line(gx(i*60),top,gx(i*60),top-4*h);}
   label('TOTAL',right+7,top+5,7,true);
   line(576,top,576,top-4*h);
   for(let j=0;j<=4;j++){line(left,top-h*j,576,top-h*j);if(j<4){label((j+1)+'. '+dutyLabels[j],36,gy(j)-3,8);label(grid.blank?'_____':dutyDuration(grid.minutes[j]),right+5,gy(j)-3,8,true);
    for(let i=0;i<96;i++)if(i%4!==0)line(gx(i*15),top-h*j,gx(i*15),top-h*j-(i%2===0?6:3),.35);
   }}
   const guide=sheet.planned||[],timeline=dutyTimeline(grid,guide),missingMinutes=timeline.filter(s=>s.source==='unknown').reduce((sum,s)=>sum+s.end-s.start,0),missing=missingMinutes>0;
   if(missing){label('Time not recorded',36,gy(-1)-3,8);label(dutyDuration(missingMinutes),right+5,gy(-1)-3,8,true);
    line(left,gy(-1)+8,right,gy(-1)+8,.35);line(left,gy(-1)-8,right,gy(-1)-8,.35);
   }
   const trace=(source:TimelineSource,x:number,a:number,end:number,b:number)=>{
    if(source==='recorded')return line(x,a,end,b,2.1);
    page.drawLine({start:{x,y:a},end:{x:end,y:b},thickness:1.5,color:source==='unknown'?rgb(.47,.34,.19):rgb(.38,.38,.38),dashArray:source==='unknown'?[1,2.5]:[3,2]});
   };
   for(const s of timeline)trace(s.source,gx(s.start),gy(s.lane),gx(s.end),gy(s.lane));
   for(const t of timelineTransitions(timeline))trace(t.source,gx(t.minute),gy(t.from),gx(t.minute),gy(t.to));
   const remark=top-4*h-(missing?35:11);
   label('Remarks',36,remark-10,8,true);line(left,remark,right,remark);line(left,remark-18,right,remark-18);
   for(let i=0;i<=96;i++)line(gx(i*15),remark,gx(i*15),remark-(i%4===0?18:i%2===0?6:3),.35);
   y=remark-33;
   if(!grid.blank){label('Recorded: '+dutyDuration(1440-grid.unknown)+' | Unrecorded or unclassified: '+dutyDuration(grid.unknown),36,y,9,true);y-=12;label('12A = midnight; 12P = noon. Dotted line = unknown time, not a duty status.',36,y,8);y-=14;}
   else {label('Midnight (12A) to midnight (12A); 12P = noon. School training record.',36,y,8);y-=14;}
   if(guide.length){label('DASHED = scheduled guide only, not verified or credited duty time.',36,y,8,true);y-=14;}
   if(grid.issues){label('Review incomplete, conflicting or break-containing activity intervals below.',36,y,8);y-=14;}
  };
  for(const [index,raw] of sheet.lines.entries()){
   let line='';
   for(const ch of raw.replace(/[\r\n\t]/g,' ')){
    const safe=supported.has(ch.codePointAt(0)!)?ch:'?';
    if(font.widthOfTextAtSize(line+safe,10)>535){if(y<65)add();draw(line,36,y);y-=14;line=''}
    line+=safe;
   }
   if(y<65)add();draw(line,36,y);y-=16;
   if(index===0&&sheet.duty)graph();
  }
  if(sheet.duty){if(y<100)add();rule(36,y,576,y);y-=20;draw('Student signature __________________________     Date __________',36,y);draw('Instructor verification ________________________     Date __________',36,y-24);}
  if(sheet.bars){
   if(y<230)add();
   y-=12;draw('Recorded windows (gross intervals, breaks shown above) | Campus local time',36,y,10,true);y-=25;
   for(let i=0;i<=24;i++){draw(String(i),107+i*19,y+4,7);rule(110+i*19,y,110+i*19,y-72)}
   for(let j=0;j<=4;j++){rule(110,y-18*j,566,y-18*j);if(j<4)draw(['Classroom','Other training','Driving','Observation'][j],36,y-13-j*18,9)}
   for(const b of sheet.bars)rule(110+b.start*19/60,y-9-b.lane*18,110+b.end*19/60,y-9-b.lane*18,4);
   y-=110;draw('Student acknowledgment _____________________    Date __________',36,y);
   draw('Instructor verification _______________________    Date __________',36,y-25);
  }
 }
 return doc.save();
}
