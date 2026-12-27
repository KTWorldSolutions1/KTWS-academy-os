import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import type {Sheet} from './training-statements.ts';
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
   draw('Instructional record only | Not a driver duty-status log | Page '+doc.getPageCount(),36,23,9);
   y=690;
  };
  add();
  for(const raw of sheet.lines){
   let line='';
   for(const ch of raw.replace(/[\r\n\t]/g,' ')){
    const safe=supported.has(ch.codePointAt(0)!)?ch:'?';
    if(font.widthOfTextAtSize(line+safe,10)>535){if(y<65)add();draw(line,36,y);y-=14;line=''}
    line+=safe;
   }
   if(y<65)add();draw(line,36,y);y-=16;
  }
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
