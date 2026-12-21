import type {RecordData as R} from './training.ts';
export const historicalTheoryKind='theory-history';
export function historicalTheoryFor(student:R,records:R[]){return records.find(r=>r.kind===historicalTheoryKind&&r.status==='Manager attested'&&r.campusId===student.campusId&&r.studentIds?.includes(student.id));}
