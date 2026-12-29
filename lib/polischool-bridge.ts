import {activeSessions,duration,validateRecord,type RecordData as R} from './training.ts';
import {attendanceChangeProblem,attendanceTotals,attendanceWeek} from './attendance.ts';
import {fieldClock,fieldInterval,fieldZone,intersects} from './field-time.ts';
import {historicalCeilingIssue} from './polischool-audit.ts';
import {transferHold} from './school-transfers.ts';

export const classroomSource='PoliSchool classroom import';
export const exchangeRoles=['Owner','Regional admin','Campus manager'];
export const classroomColumns=['student_number','source_entry_id','date','attendance','start','end','break_minutes','hours','instructor_email','source_reference'];
const present=(x:any)=>['Present','Late','Left early'].includes(x.attendance);
const text=(v:unknown)=>String(v??'').trim();
const same=(a:any,b:any)=>['date','attendance','start','end','breakMinutes','hours','employeeId','reconciliationSource'].every(k=>String(a[k]??'')===String(b[k]??''));
const findStudent=(rows:R[],campus:string,n:string)=>rows.filter(r=>r.kind==='students'&&r.campusId===campus&&text(r.studentNumber)===n);
const findStaff=(rows:R[],campus:string,email:string)=>rows.filter(r=>r.kind==='staff'&&r.campusIds?.includes(campus)&&['Instructor','Campus manager'].includes(r.accessRole)&&text(r.email).toLowerCase()===email.toLowerCase());
const dateOK=(d:string)=>attendanceWeek(d).length>0;
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const allowedKeys=new Set(['id','source','externalAttendanceId','date','attendance','phase','skill','mode','studentOperatedVehicle','start','end','breakMinutes','hours','instructor','employeeId','reconciliationSource','notes']);
function sessionIssue(s:R,x:any,records:R[],now:string){
 const day=fieldClock(now,fieldZone(records,s.campusId)).date;
 if(Object.keys(x).some(k=>!allowedKeys.has(k))||x.source!==classroomSource||typeof x.id!=='string'||!x.id.startsWith('poli:')||x.id.length>100||x.phase!=='Classroom'||x.skill!=='Classroom theory'||x.mode!=='Instruction'||x.studentOperatedVehicle!==false||x.correctionOf)return 'Use the reviewed classroom-only import format.';
 if(typeof x.externalAttendanceId!=='string'||x.externalAttendanceId!==text(x.externalAttendanceId)||!text(x.externalAttendanceId)||text(x.externalAttendanceId).length>120||!dateOK(x.date)||x.date>day||s.startDate&&x.date<s.startDate||!['Present','Absent','Excused','Late','Left early'].includes(x.attendance))return 'Check the source ID, status and actual attendance date.';
 if(!Number.isFinite(x.hours)||x.hours<0||x.hours>12||present(x)!==(x.hours>0)||!Number.isInteger(x.breakMinutes)||x.breakMinutes<0||x.breakMinutes>720)return 'Enter verified hours and break minutes, zero hours for absence.';
 if(typeof x.reconciliationSource!=='string'||x.reconciliationSource.trim().length<20||x.reconciliationSource.length>1000||x.notes!==x.reconciliationSource)return 'Include the original attendance report reference (20–1,000 characters).';
 const staff=records.find(r=>r.kind==='staff'&&r.id===x.employeeId&&r.campusIds?.includes(s.campusId)&&['Instructor','Campus manager'].includes(r.accessRole));
 if(!staff||text(staff.name)!==x.instructor)return 'Match the actual classroom instructor in this campus.';
 if(x.start||x.end){if(!present(x)||!clock.test(x.start)||!clock.test(x.end)||!fieldInterval(x.date,x.start,x.end,fieldZone(records,s.campusId),now)||duration(x.start,x.end,x.breakMinutes)!==x.hours)return 'Actual start, end and credited hours must agree; do not invent times.';}
 else if(x.breakMinutes!==0)return 'An untimed source total must already exclude breaks.';
 if(present(x)){
  const hold=transferHold(records,s.id,'Classroom',x.date);if(hold)return hold;
  if(records.some(r=>r.kind==='yard-turns'&&r.studentId===s.id&&r.campusId===s.campusId&&r.date===x.date&&['In progress','Completed'].includes(r.status)&&(!x.start||!x.end||intersects(fieldInterval(x.date,x.start,x.end,fieldZone(records,s.campusId),now)!.startedAt,fieldInterval(x.date,x.start,x.end,fieldZone(records,s.campusId),now)!.endedAt,r.startedAt,r.status==='In progress'?now:r.endedAt))))return 'Classroom credit conflicts with a yard turn. Review the original logs.';
 }
 return null;
}
function duplicateIssue(student:R,x:any,records:R[],now:string){
 const sourceRows=records.filter(r=>r.kind==='students'&&r.campusId===student.campusId).flatMap(r=>(r.sessions||[]).filter((y:any)=>y.source===classroomSource&&y.externalAttendanceId===x.externalAttendanceId).map((y:any)=>({student:r,row:y})));
 if(sourceRows.length) return sourceRows.length===1&&sourceRows[0].student.id===student.id&&activeSessions(student).some((y:any)=>y.id===sourceRows[0].row.id)&&same(sourceRows[0].row,x)?'Already imported':'Source entry already exists or was corrected; review its history.';
 const dayRows=activeSessions(student).filter((r:any)=>r.date===x.date);
 if(dayRows.some((r:any)=>r.phase==='Classroom'&&r.attendance===x.attendance&&r.hours===x.hours&&r.start===x.start&&r.end===x.end&&r.instructor===x.instructor))return 'Matching local attendance already recorded';
 if(dayRows.some((r:any)=>r.phase==='Classroom'&&(!present(r)||!present(x)||!r.start||!r.end||!x.start||!x.end||r.start<x.end&&x.start<r.end)))return 'Conflicting classroom record for this date; review before importing.';
 return null;
}
// Exact normalized CSV format; not a vendor API or native PoliSchool import format.
function parseCSV(raw:string){
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false;
 for(let i=0;i<raw.length;i++){const c=raw[i];if(quoted){if(c==='"'){if(raw[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c==='"'&&!cell&&!closed){quoted=true;continue;}
  if(c===','||c==='\n'||c==='\r'){row.push(cell);cell='';closed=false;if(c!==','){if(c==='\r'&&raw[i+1]==='\n')i++;rows.push(row);row=[];}continue;}
  if(closed||c==='"')throw Error('Invalid CSV quoting.');cell+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');if(row.length||cell||closed){row.push(cell);rows.push(row);}
 return rows.filter(r=>r.some(c=>c.trim()));
}
export function previewClassroom(raw:string,records:R[],campus:string,now:string,makeId=()=>crypto.randomUUID()){
 const errors:string[]=[],skipped:string[]=[],rows:{student:R;session:any}[]=[];
 if(!raw.trim())return {errors,skipped,rows,updates:[] as R[]};
 let table:string[][];try{if(raw.length>250000)throw Error('Use a file under 250 KB.');table=parseCSV(raw.replace(/^\uFEFF/,''));}catch(e:any){return {errors:[e.message],skipped,rows,updates:[] as R[]};}
 if(table[0]?.map(text).join(',')!==classroomColumns.join(','))return {errors:['Use the classroom exchange template and keep the exact column headings.'],skipped,rows,updates:[] as R[]};
 if(table.length>61)return {errors:['Import at most 60 attendance rows per batch.'],skipped,rows,updates:[] as R[]};
 const working=records.slice(),seen=new Set<string>();
 for(const [i,cols] of table.slice(1).entries()){
  const label='Row '+(i+2)+': ';
  if(cols.length!==classroomColumns.length){errors.push(label+'Column count differs from the template.');continue;}
  const [number,externalAttendanceId,date,attendance,start,end,breaks,hours,instructorEmail,reference]=cols.map(text);
  const students=findStudent(working,campus,number),staff=findStaff(working,campus,instructorEmail);
  if(!number||students.length!==1||!instructorEmail||staff.length!==1){errors.push(label+'Match exactly one campus student number and instructor email.');continue;}
  const s=students[0],teacher=staff[0];
  if(!hours||seen.has(externalAttendanceId)){errors.push(label+'Missing hours or repeated source entry ID in this file.');continue;}seen.add(externalAttendanceId);
  const x={id:'poli:'+makeId(),source:classroomSource,externalAttendanceId,date,attendance,phase:'Classroom',skill:'Classroom theory',mode:'Instruction',studentOperatedVehicle:false,start,end,breakMinutes:Number(breaks||0),hours:Number(hours),instructor:teacher.name,employeeId:teacher.id,reconciliationSource:reference,notes:reference};
  const invalid=sessionIssue(s,x,working,now);if(invalid){errors.push(label+invalid);continue;}
  const duplicate=duplicateIssue(s,x,working,now);
  if(duplicate){if(['Already imported','Matching local attendance already recorded'].includes(duplicate))skipped.push(label+duplicate);else errors.push(label+duplicate);continue;}
  const proposed={...s,sessions:[...(s.sessions||[]),x]};
  const issue=validateRecord(proposed,s)||attendanceChangeProblem(proposed,s,fieldClock(now,fieldZone(working,campus)).date)||historicalCeilingIssue(proposed,s,working);
  if(issue){errors.push(label+issue);continue;}
  rows.push({student:s,session:x});working[working.indexOf(s)]=proposed;
 }
 const updates=working.filter(r=>r.kind==='students'&&rows.some(x=>x.student.id===r.id));
 return {errors,skipped,rows,updates};
}
// The generic records API enforces the same rules and source uniqueness, including direct requests.
export function classroomImportIssue(batch:R[],current:R[],role:string,now:string){
 const marked=(x:any)=>x&& (x.source===classroomSource||x.externalAttendanceId!==undefined||String(x.id).startsWith('poli:'));
 const importing=batch.some(s=>s.kind==='students'&&Array.isArray(s.sessions)&&s.sessions.slice(current.find(r=>r.id===s.id)?.sessions?.length||0).some(marked));
 if(!importing)return null;
 if(batch.some(s=>s.kind!=='students'||!Array.isArray(s.sessions)||!s.sessions.slice(current.find(r=>r.id===s.id)?.sessions?.length||0).length||s.sessions.slice(current.find(r=>r.id===s.id)?.sessions?.length||0).some((x:any)=>!marked(x)))||new Set(batch.map(s=>s.campusId)).size!==1)return 'Import classroom attendance separately for one campus.';
 const working=current.slice();
 for(const s of batch.filter(r=>r.kind==='students')){
  const old=current.find(x=>x.id===s.id);
  const added=(s.sessions||[]).slice(old?.sessions?.length||0);
  if(!added.some((x:any)=>x.source===classroomSource||x.externalAttendanceId!==undefined||String(x.id).startsWith('poli:')))continue;
  if(!exchangeRoles.includes(role)||!old||s.campusId!==old.campusId||!text(old.studentNumber)||findStudent(current,old.campusId,text(old.studentNumber)).length!==1||s.studentNumber!==old.studentNumber||s.status!==old.status||added.some((x:any)=>x.source!==classroomSource))return 'Only campus management can import verified classroom attendance to existing student records.';
  if(Object.keys({...old,...s}).some(k=>!['sessions','revision'].includes(k)&&JSON.stringify(old[k]??null)!==JSON.stringify(s[k]??null)))return 'Classroom import may only append attendance, not edit student profiles.';
  let prior=working.find(x=>x.id===s.id)!;
  for(const x of added){
   const problem=sessionIssue(prior,x,working,now)||duplicateIssue(prior,x,working,now);if(problem)return problem;
   const next={...prior,sessions:[...(prior.sessions||[]),x]};working[working.indexOf(prior)]=next;prior=next;
  }
 }
 return null;
}

// Digital Logs can exist before they become dated attendance sessions.
export function classroomWatchIssue(student:R,entry:any,records:R[],watches:any[],now:string){
 if(!present(entry))return null;
 const interval=entry.start&&entry.end?fieldInterval(entry.date,entry.start,entry.end,fieldZone(records,student.campusId),now):null;
 for(const watch of watches){
  if(watch.state==='Excluded'||watch.campus!==student.campusId||watch.day!==entry.date||watch.student!==student.id)continue;
  let events:any[];try{events=typeof watch.events==='string'?JSON.parse(watch.events):watch.events;}catch{return 'An existing Digital Log requires review before importing classroom attendance.';}
  if(!Array.isArray(events)||!events[0]?.at||!interval||intersects(interval.startedAt,interval.endedAt,events[0].at,events.find(x=>x.op==='finish')?.at||now))return 'Classroom attendance conflicts with existing Digital Log evidence. Reconcile the original log before importing.';
 }
 return null;
}

export function exchangeCSV(headers:string[],rows:unknown[][]){
 const cell=(v:unknown)=>{const s=String(v??'').replace(/[\r\n\t]/g,' ');return '"'+(/^\s*[=+@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';};
 return [headers.map(cell).join(','),...rows.map(r=>r.map(cell).join(','))].join('\r\n');
}
export function instructionalExchange(records:R[],campus:string,from:string,to:string){
 const within=(d:string)=>dateOK(d)&&d>=from&&d<=to;
 const valid=dateOK(from)&&dateOK(to)&&from<=to&&(Date.parse(to)-Date.parse(from))/86400000<=92;
 const students=valid?records.filter(r=>r.kind==='students'&&r.campusId===campus):[];
 const name=(id:string)=>records.find(r=>r.id===id)?.name||'';
 const studentInfo=(s:R)=>[s.studentNumber||'',s.id,s.name];
 const attendance=students.flatMap(s=>activeSessions(s).filter((x:any)=>within(x.date)).map((x:any)=>({s,x})));
 const field=attendance.filter(({x})=>['Yard','Road'].includes(x.phase));
 const classroom=attendance.filter(({x})=>x.phase==='Classroom');
 const turns=valid?records.filter(r=>r.kind==='yard-turns'&&r.campusId===campus&&r.status==='Completed'&&within(r.date)&&students.some(s=>s.id===r.studentId)):[];
 const evaluations=students.flatMap(s=>(s.evaluations||[]).filter((x:any)=>['Yard','Road'].includes(x.phase)&&within(x.date)).map((x:any)=>({s,x})));
 const handoffs=valid?records.filter(r=>r.kind==='yard-handoffs'&&r.campusId===campus&&r.status==='Submitted'&&within(r.date)):[];
 const evidenceRows=[...turns.map(r=>{const s=students.find(x=>x.id===r.studentId)!;return [...studentInfo(s),r.date,'Yard turn (not attendance)',r.id,r.activity,r.mode,r.minutes,fieldClock(r.startedAt,fieldZone(records,campus)).time,fieldClock(r.endedAt,fieldZone(records,campus)).time,name(r.employeeId),name(r.unitId),'',r.notes||''];}),
 ...evaluations.map(({s,x})=>[...studentInfo(s),x.date,'Maneuver evaluation (not attendance)',x.id,x.skill,x.level,'','','',x.instructor,'',x.signed?'Signed':'Not signed',x.notes||'']),...handoffs.map(r=>['','','',r.date,'Instructor daily update (not attendance)',r.id,'','','','','',name(r.employeeId),'','',r.notes||''])];
 const summary=students.map(s=>{const sessions=attendance.filter(r=>r.s.id===s.id).map(r=>r.x);const t=attendanceTotals({...s,sessions});return [...studentInfo(s),t.classroom,t.preTrip,t.range,t.road,t.observation,t.roadUnclassified,t.driving,t.night,t.attendance,t.absences];});
 const fieldsCSV=exchangeCSV(['student_number','academy_student_id','student','date','session_id','attendance','phase','skill','mode','attendance_hours','student_driving_hours_subset','observation_hours_subset','night_hours_subset','start','end','break_minutes','instructor','truck','source','replaces','progress_rating','instructional_notes'],field.map(({s,x})=>{const t=attendanceTotals({...s,sessions:[x]});return [...studentInfo(s),x.date,x.id,x.attendance,x.phase,x.skill,x.mode,t.attendance,t.driving,t.observation,t.night,x.start,x.end,x.breakMinutes,x.instructor,name(x.unitId),x.source||'Academy OS',x.correctionOf,x.mood,x.notes];}));
 return {valid,fieldCount:field.length,classroomCount:classroom.length,importedClassroom:classroom.filter(({x})=>x.source===classroomSource).length,turnCount:turns.length,evaluationCount:evaluations.length,handoffCount:handoffs.length,missingNumbers:students.filter(s=>!text(s.studentNumber)&&attendance.some(x=>x.s.id===s.id)).length,fieldsCSV,evidenceCSV:exchangeCSV(['student_number','academy_student_id','student','date','record_type','source_id','skill','mode_or_grade','operational_minutes_not_attendance','start','end','instructor','truck','evaluation_signoff','notes'],evidenceRows),summaryCSV:exchangeCSV(['student_number','academy_student_id','student','classroom_hours','pretrip_hours','range_hours','road_driving_hours','observation_hours','unclassified_road_hours','actual_driving_subset','night_driving_subset','total_attendance_hours','absence_days'],summary)};
}
