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

## Reviewed instructional exchange (Daily review)

Campus management can import a **school-owned normalized CSV**, after checking the original dated classroom register. Template columns: `student_number,source_entry_id,date,attendance,start,end,break_minutes,hours,instructor_email,source_reference`. Use an immutable source entry ID within the campus. Dates are YYYY-MM-DD; actual clock times HH:MM in the campus timezone. For documented net attendance without times, leave both clocks blank and set breaks to zero. Include the original document reference. No aggregate hours, generated timestamps, automatic credit or external writes. Preview, reconcile duplicates and conflicts, confirm, save and reopen the source-linked records. Existing corrections remain in attendance history.

The date-scoped field attendance export contains canonical yard/road sessions including driving and observation subsets. The separate evidence export contains completed yard turns, field evaluations and submitted instructor updates, without adding operational minutes to attendance totals. Combined dated student hours exclude cumulative audit snapshots; a zero is not proof of absence. Review completeness and authorized recipients.

All files are school-owned reconciliation formats, **not** verified native PoliSchool imports. Before transmitting, obtain vendor-supported API or import specifications, stable student and attendance identifiers, field/category mappings, authorized service access, correction and idempotency semantics, and real delivery receipts. No external credentials are requested or stored by this exchange.

### Daily allocation and corrected activity

Training Hours offers the campus-scoped roster across all cohorts, including historical student records. A source snapshot is a vendor-reported cumulative comparison, not attendance or a categorized drive log. A reviewed missing segment is added only with its original activity date, instructor and source; actual road or range driving requires a real vehicle and time interval. Management can choose an existing attended segment and correct time and activity by appending a zero-credit void and a documented replacement; the original stays in history. The server enforces source ceilings, identity, conflict checks, revision and authorization. Classroom import remains a verified dated source exchange, not direct synchronization.
