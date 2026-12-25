import type {RecordData as R} from './training.ts';
export const attendanceAuditKind='source-attendance-audits';
export const auditRoles=['Owner','Regional admin','Campus manager'];
const normalized=(s:unknown)=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
export function parseAttendanceAudit(raw:string,students:R[]){
 const errors:string[]=[],rows:{student:R;attended:number;offered:number;notes:string}[]=[];const seen=new Set<string>();
 for(const [index,line] of raw.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const [name,a,o,...note]=line.split('|').map(x=>x.trim());const matches=students.filter(s=>normalized(s.name)===normalized(name));
  const attended=Number(a),offered=Number(o);
  if(matches.length!==1){errors.push('Line '+(index+1)+': match exactly one student in this campus.');continue;}
  if(seen.has(matches[0].id)){errors.push('Line '+(index+1)+': duplicate student.');continue;}
  if(!a||!o||!Number.isFinite(attended)||!Number.isFinite(offered)||attended<0||offered<attended||offered>2000){errors.push('Line '+(index+1)+': use valid credited and offered hours.');continue;}
  seen.add(matches[0].id);rows.push({student:matches[0],attended,offered,notes:note.join(' | ').slice(0,2200)});
 }
 return {rows,errors};
}
export function attendanceAuditProblem(r:R,old:R|undefined,records:R[]){
 if(r.kind!==attendanceAuditKind)return null;
 if(old)return 'Source attendance snapshots cannot be overwritten. Add a new reviewed snapshot.';
 const student=records.find(s=>s.kind==='students'&&s.id===r.studentId);
 if(!student||!student.campusId||student.campusId!==r.campusId)return 'Choose a student in the source campus.';
 if(r.status!=='Needs category reconciliation'||r.source!=='PoliSchool'||typeof r.asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.asOf)||!Number.isFinite(r.sourceAttended)||!Number.isFinite(r.sourceOffered)||r.sourceAttended<0||r.sourceOffered<r.sourceAttended||r.sourceOffered>2000||typeof r.sourceNotes!=='string'||r.sourceNotes.length>2200)return 'Enter a valid PoliSchool attendance snapshot.';
 if(records.some(x=>x.id!==r.id&&x.kind===attendanceAuditKind&&x.studentId===r.studentId&&x.asOf===r.asOf&&x.sourceAttended===r.sourceAttended&&x.sourceOffered===r.sourceOffered&&x.sourceNotes===r.sourceNotes))return 'An identical source attendance snapshot already exists.';
 return null;
}
