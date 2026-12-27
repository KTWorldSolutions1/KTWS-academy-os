# Attendance and PoliSchool comparison

The Lone Star tenant requires sign-in. Its authenticated roster, fields, daily and weekly behavior, bulk defaults, attribution, corrections, history, category rules, cumulative totals and print/export formats remain unverified. These are Academy OS semantics for comparison only. Do not map by column position or upload the CSV to PoliSchool.

| Operation | Academy OS record and review rule | External confirmation needed |
| --- | --- | --- |
| Roster | Scope students by campus, training group and search. Check the student ID before saving. | Campus, class, cohort and stable student keys |
| Daily / weekly | Local session date, Monday through Sunday review. Choose a day to edit. A blank day proves nothing. | Week boundary, date and status codes |
| Bulk | Prepare entries, review individual exceptions, confirm and save. No credit from schedules. | Selection, exceptions and commit behavior |
| Attendance | Active session hours, times less breaks or documented net classroom or yard totals. Missed hours require separate evidence. | Units, rounding and break rules |
| Categories | Phase, skill and mode distinguish classroom, yard including pre-trip and backing, road and observation. Other approved instruction needs notes. | Curriculum codes and overlap rules |
| Driving | Explicit student operation in driving mode. Night time is a documented subset. Never add driving, observation or other subsets to attendance again. | Vehicle operation and night evidence |
| History | Student ID, session ID, instructor, correctionOf and correctionReason. Keep originals. Check the individual record and program requirements. | Instructor IDs, correction chain and accepted program hours |
| Reporting | Authorized weekly print and CSV reflect the filtered roster. Review before releasing student information. | Report filters, export schema and allowed recipients |

## Existing manual comparison

Use the existing scoped audit parser for a supplied name, credited hours, offered hours and notes. Resolve ambiguous names before proceeding. Compare a source-attendance-audits snapshot by campusId, studentId and asOf using sourceAttended, sourceOffered and sourceNotes. Never add a snapshot to session totals or infer absences from offered hours. The instructional outbox and comparison CSV support manual review only. Neither proves external delivery.

Before enabling any synchronization, inspect redacted examples with an authorized operator, confirm each mapping above, reconcile discrepancies and verify duplicate handling. Administrative migration remains outside this scope.
