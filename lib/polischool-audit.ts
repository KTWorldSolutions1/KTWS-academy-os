import {activeSessions,recordedTrainingHours,today,type RecordData as R} from './training.ts';
export const attendanceAuditKind='source-attendance-audits';
export const auditRoles=['Owner','Regional admin','Campus manager'];
const normalized=(s:unknown)=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
export function parseAttendanceAudit(raw:string,students:R[]){
 const errors:string[]=[],rows:{student:R;attended:number;offered:number;notes:string;reportedAttended?:number;reportedOffered?:number}[]=[];const seen=new Set<string>();
 for(const [index,line] of raw.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const [name,a,o,...note]=line.split('|').map(x=>x.trim());const matches=students.filter(s=>normalized(s.name)===normalized(name));
  const attended=Number(a),offered=Number(o);
  if(matches.length!==1){errors.push('Line '+(index+1)+': match exactly one student in this campus.');continue;}
  if(seen.has(matches[0].id)){errors.push('Line '+(index+1)+': duplicate student.');continue;}
  if(!a||!o||!Number.isFinite(attended)||!Number.isFinite(offered)||attended<0||offered<attended||offered>2000){errors.push('Line '+(index+1)+': use valid credited and offered hours.');continue;}
  // Optional exact displayed vendor total when the source includes future weeks.
  // The ordinary credited/offered columns retain only the cutoff-safe amounts.
  const marker=note.at(-1)?.match(/^reported=([0-9]+(?:\.[0-9]+)?)\/([0-9]+(?:\.[0-9]+)?)$/i);
  const reportedAttended=marker?Number(marker[1]):undefined,reportedOffered=marker?Number(marker[2]):undefined;
  if(marker&&(reportedAttended!<attended||reportedOffered!<offered||reportedOffered!<reportedAttended!||reportedOffered!>2000)){errors.push('Line '+(index+1)+': displayed source totals must include the cutoff totals.');continue;}
  seen.add(matches[0].id);rows.push({student:matches[0],attended,offered,notes:(marker?note.slice(0,-1):note).join(' | ').slice(0,2200),...(marker?{reportedAttended,reportedOffered}:{})});
 }
 return {rows,errors};
}
export function attendanceAuditProblem(r:R,old:R|undefined,records:R[]){
 if(r.kind!==attendanceAuditKind)return null;
 if(old)return 'Source attendance snapshots cannot be overwritten. Add a new reviewed snapshot.';
 const student=records.find(s=>s.kind==='students'&&s.id===r.studentId);
 if(!student||!student.campusId||student.campusId!==r.campusId)return 'Choose a student in the source campus.';
 if(r.status!=='Needs category reconciliation'||r.source!=='PoliSchool'||typeof r.asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.asOf)||r.asOf>today()||!Number.isFinite(r.sourceAttended)||!Number.isFinite(r.sourceOffered)||r.sourceAttended<0||r.sourceOffered<r.sourceAttended||r.sourceOffered>2000||typeof r.sourceNotes!=='string'||r.sourceNotes.length>2200)return 'Enter a valid PoliSchool attendance snapshot.';
 if((r.sourceReportedAttended!=null||r.sourceReportedOffered!=null)&&(!Number.isFinite(r.sourceReportedAttended)||!Number.isFinite(r.sourceReportedOffered)||r.sourceReportedAttended<r.sourceAttended||r.sourceReportedOffered<r.sourceOffered||r.sourceReportedAttended>r.sourceReportedOffered||r.sourceReportedOffered>2000))return 'Enter valid displayed vendor totals including the cutoff balance.';
 if(records.some(x=>x.id!==r.id&&x.kind===attendanceAuditKind&&x.studentId===r.studentId&&x.asOf===r.asOf&&x.sourceAttended===r.sourceAttended&&x.sourceOffered===r.sourceOffered&&x.sourceNotes===r.sourceNotes&&x.sourceReportedAttended===r.sourceReportedAttended&&x.sourceReportedOffered===r.sourceReportedOffered))return 'An identical source attendance snapshot already exists.';
 return null;
}


/** A source credit is not classified instruction. Compare like-for-like through the
 * snapshot date, never inflate a training session, and never add the two totals. */
export function sourceAttendanceSummary(student:R,records:R[]){
 const snapshot=records.filter(r=>r.kind===attendanceAuditKind&&r.studentId===student.id&&r.campusId===student.campusId&&r.source==='PoliSchool'&&Number.isFinite(r.sourceAttended)&&Number.isFinite(r.sourceOffered)&&/^\d{4}-\d{2}-\d{2}$/.test(r.asOf||'')).sort((a,b)=>String(b.asOf).localeCompare(String(a.asOf))||String(b.auditedAt||'').localeCompare(String(a.auditedAt||''))||b.id.localeCompare(a.id))[0];
 if(!snapshot)return null;
 const round=(n:number)=>Math.round(n*100)/100;
 const dated=activeSessions(student).filter(s=>['Present','Late','Left early'].includes(s.attendance)&&s.date&&s.date<=snapshot.asOf);
 const recorded=round(dated.reduce((n,s)=>n+Number(s.hours||0),0));
 return {asOf:snapshot.asOf,credited:round(snapshot.sourceAttended),offered:round(snapshot.sourceOffered),recordedThroughDate:recorded,difference:round(snapshot.sourceAttended-recorded),...(Number.isFinite(snapshot.sourceReportedAttended)&&Number.isFinite(snapshot.sourceReportedOffered)?{reportedCredited:round(snapshot.sourceReportedAttended),reportedOffered:round(snapshot.sourceReportedOffered)}:{})};
}

/** Show the vendor's exact latest credited attendance and locally documented
 * training as different measures. Never sum or silently substitute them. */
export function studentRosterHourLabel(student:R,records:R[]){
 const source=sourceAttendanceSummary(student,records),logged=recordedTrainingHours(student);
 return source?(source.reportedCredited??source.credited)+' hrs PoliSchool (as of '+source.asOf+')'+(source.reportedCredited!=null&&source.reportedCredited!==source.credited?' · '+source.credited+' hrs through cutoff':'')+' · '+logged+' hrs documented':logged+' hrs documented · PoliSchool not verified';
}

// A cumulative source is a comparison ceiling through its cutoff, never a new session.
export function historicalCeilingIssue(student:R,previous:R|undefined,records:R[]){
 if(!previous)return null;
 const original=sourceAttendanceSummary(previous,records);
 if(!original||!(student.sessions||[]).slice(previous.sessions?.length||0).some((r:any)=>r.date<=original.asOf))return null;
 const after=sourceAttendanceSummary({...student,campusId:previous.campusId},records);
 if(!after||after.recordedThroughDate>Math.max(original.credited,original.recordedThroughDate))
  return 'Hours through '+original.asOf+' exceed the documented PoliSchool total. Review the source and dated logs before adding credit.';
 return null;
}
export function historicalLedger(student:R,records:R[]){
 const source=sourceAttendanceSummary(student,records);
 if(!source)return null;
 const later=activeSessions(student).filter((x:any)=>x.date>source.asOf&&['Present','Late','Left early'].includes(x.attendance));
 const subsequent=Math.round(later.reduce((n:number,x:any)=>n+Number(x.hours),0)*100)/100;
 return {...source,subsequent,comparisonTotal:source.difference<0?null:Math.round((source.credited+subsequent)*100)/100};
}
