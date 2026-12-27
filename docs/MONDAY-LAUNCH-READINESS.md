# Greensboro · December 28 launch decision

Local review on 2026-12-25 at branch academy-os-monday-launch, base 9450646. Hold instructional rollout and production deployment. PoliSchool writes disabled.

## Evidence

The existing application included role and campus controls, assignments, truck checks, attendance, yard turns, closeout, historical attestations, preflight, intelligence and mobile shell. See ACADEMY_OS_3_PROGRESS.md for fixes, files and repeatable verification. Local and Worker builds, all 81 suite scripts and isolated mobile Chrome passed after resolving an ordering failure in safety review history. The time clock had a missing independent route and tables. Authenticated tests cover unlinked owner, duplicate punches, instructor activation and isolation. Browser smoke used synthetic accounts at 390px, daily/weekly print media, actual turn queue/start/end and persisted timestamps, owner notifications and offline navigation. No actual private records were reconciled.

## Release blockers

1. Management must verify identities, latest attendance corrections, the November historical variance, approved program hours and current curriculum. Approve instructors, trucks, readiness and rotations from school evidence. No final schedule issued.
2. Finish and rehearse end-to-end publication, roster and revision controls, attendance, road, observation, skills, closeout, manager review and graduate follow-up in one synthetic day. Current coverage combines separate API, rule and browser checks. Physical iPhone and Android, push and offline instructional draft recovery remain unverified. Chrome emulation has no physical device coverage. Test concurrent operations across devices and DST-sensitive dates.
3. Vendor FAQ https://polischool.net/faqs/ does not establish a supported import contract for this tenant. Obtain authorized specifications, mappings, credentials, correction and receipt semantics. Internal review covers completed lessons with linked attendance only. No verified file export, external reconciliation or live sync. No regulatory rules changed. Verify authoritative sources and obtain management approval before encoding changes.
4. GitHub visibility is PUBLIC. Example ID matches replaced locally. Limited tracked-file checks do not clear all history or untracked changes. Complete confidential-data and full source review including pre-existing manifest/lockfile work. No commit. Local schema additions mirror existing payroll definitions. Verify live D1, R2, origin, production flags and release identity separately. Student portal and file gates remain closed in checked-in config.
5. Confirm pre-change D1 bookmark, school-controlled recovery artifact, key recovery, isolated restore, prior Worker rollback and signed-in campus acceptance. Synthetic restore tests alone do not verify production recovery. No live verification or deployment attempted. Obtain explicit approval before production deployment, production migration, external PoliSchool writes or mass communication. The deploy script applies remote SQL before publishing.

## Addendum results · December 25

The synthetic manager publication and instructor rehearsal now pass in mobile Chrome using the December 28 test clock. The manager published five regular students and separate field blocks, revised the day, and rejected withdrawn, stale and unauthorized updates. Instructor attendance and skills were exercised through authenticated API calls, with browser controls for yard timing, handoff and opening daily review. This does not establish real instructional readiness. Both builds and 82 test scripts passed.

The scoped read-only D1 check is complete. Enrollment discrepancies, missing identity evidence, unconfirmed closures and independent attendance verification prevent publication of a real roster. The private report is outside the project. The prior release gates remain in effect. No production changes were made.

## Expanded reconciliation · hold remains

Account linkage, coverage, missing enrollment evidence and fleet readiness prevent release. The revised fictional rehearsal covers a ceremony-recognized graduate with a retained instructional phase. Manual daily comparison works independently of vendor transport. Local tests do not establish live access or authorization. See the restricted manager report delivered separately for the operational proposal and review checklist.

## December 27 operational review

Hold full campus certification pending authenticated enrollment, portal authorization, equipment and role acceptance. Use Pilot User Access for one-person activation. For username-only access, issue a private link when the employee is present. Email delivery requires a real address and configured provider. Confirm activation and the campus on the recipient's own device. Student Portal Access still requires the verified original authorization and individual approval. Never use shared credentials.

In Attendance, open Training Hours and the Greensboro November 2 review. Compare source credit with active dated records through the same cutoff. The review separates later attendance and holds the comparison total when contemporaneous records exceed the source. It cannot establish driving, proficiency or graduation. Check the original approved curriculum and individual instructor logs before using Corrections. Keep any conflicting records pending. Do not enter source totals as new sessions.

For the December 28 intake, match official enrollment and campus IDs before creating missing records. Confirm orientation, instructor, program and eligibility before recording attendance. A published rotation is not a confirmed intake. Review source discrepancies, unresolved payments and approvals at closeout. Keep individual names and source documents out of Git and public reports.

For rollback use the production workflow recovery artifact and the preceding release a9efddb4e64503b221080ec64d44c0d6a28427a6. No schema changes in this increment. Username-only users require this release for access. Preserve their accounts during rollback, revoke outstanding invitations if required and recheck identity before issuing new credentials.

## December 27 management and instruction checkpoint

The release branch simplify-operations starts from a0a81a410d5542c9829c62579850b2a05513511e. No schema migration. Retain the records, audit history and signed statements if rolling the Worker back. Older releases cannot display the new administrative decisions. Consult the production release artifact for the pre-deploy D1 bookmark and the pull request for verification.

- Campus command → Management Override. Select the affected record, check its current state and submit one confirmed decision. Individual administrative graduation remains independent of training phase and the evidence checklist. Reopen Deferred management work to record the resolution reference. An administrative exception does not itself waive safety, financing, admission or regulatory controls.
- Academy One → Digital log. The assigned employee selects the confirmed block with its instructor and vehicle. Verify elapsed training and post reviewed intervals once. Only complete minutes wholly inside eligible intervals are posted. Keep partial minutes on the original statement. Reconcile pre-existing attendance before posting. After posting use auditable Attendance corrections.
- Launch gate remains open pending a current authenticated source roster, verified student access authorizations, activation by employees, reconciliation of dated evidence against source hours and signed-in acceptance on campus devices. Do not infer an individual graduation or CDL from a ceremony or a test pass.

## December 27 release acceptance

Use the isolated manager scenario in tests/student-save-browser.mjs. These are fictional expected values for the database and API checks following reload and reauthentication. Use the matching quality run for the result. Production review is read-only.

| Student 360 field | Checked value or evidence |
|---|---|
| Campus | north preserved, no campus transfer |
| Name | Fictional Save |
| Student number | FIC110 |
| Email | edited11@example.test |
| Telephone | 3365550110 |
| Address | 11 Example St |
| City | Greensboro |
| State | NC |
| ZIP | 27401 |
| Program | Class A - Winter |
| Class | save-class |
| Cohort | Fictional winter cohort |
| Funding type | Cash |
| Registration | Enrolled |
| Reported classroom hours | 45.75, zero, then 45.75 with session history preserved |
| Yard clearance | Not cleared |
| Assigned owner | Example Staff |
| Sponsor | Self |
| Tuition profile | 4000. This profile value never creates a financial transaction. |
| Theory target | 51 |
| Yard target | 51 |
| Road target | 61 |
| Driving target | 21 |
| Observation target | 40 |
| Night target | 3 |
| Graduation | One school decision, effective 2026-12-18 |
| Documentation | Deferred, underlying instruction retained |
| Current Stage | Graduated — testing pending after refresh. The original Classroom training phase remains separate. |
| Administrative note | Fictional administrative note, API readback |

Driving, range, pre-trip, observation and total session hours come from dated evidence. The separate classroom figure does not add credit. An administrative graduation cannot verify a test or CDL issuance. These separate milestones are outside this edit-form test.

For financial checks use the posted ledger. A fictional $3,000 assessment and $750 receipt leave $2,250. Compare the class, roster detail and Student 360 after focus refresh. Exclude voids and keep historical settlements separate from net receipts. No schema change or billing backfill is required.

Daily logs are assembled on request from the recorded dates. Review missing times and unsigned entries against source records before verification. Printing never creates a session. Use the approved source balance only once and keep excess dated hours separate from unclassified balances. Review shifts and vehicle holds before relying on a capacity projection.
