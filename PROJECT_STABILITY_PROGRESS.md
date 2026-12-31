# Academy OS Project Stability checkpoint

Updated 2026-12-31 Eastern. Issue #187 remains open. Freeze net-new features while stability gates are active.

## Verified environment and release
- Production API health currently reports `bd0ffe9b17b4079bada9a534d06898ed050129c7`.
- Mainline repository inventory currently contains 199 app files, 43 API route files, 136 library files and 104 test files. This is a starting inventory, not acceptance of each feature.
- PR #169 is merged. Its main production workflow deployed the expected commit, but the stable-release asset check initially failed for `signature-Ar54eB46.css`. A fresh local build of the exact production SHA and a fresh read-only production comparison both passed all 6 assets, 17 public routes and 5 anonymous access-denial checks. Failed workflow 52800794815 is rerunning the failed verification job. Check its final result before closing the release record.
- Current remote D1 time-travel bookmark was read without mutation: `00000574-00000000-00005152-fe1a3359204c1b8a45aa09b3159d0248`. Do not restore the live database. R2 backup verification from the preceding session covered 956 encrypted objects / 2,528,007,945 bytes, but it is not a current D1 export or service-recovery rehearsal.
- Yard Turns PR #169 code is in production SHA bd0ffe9. Focused local test and full npm suite passed on the branch. Live authenticated Yard acceptance has not been performed.

## Confirmed/partially confirmed production correction targets
- Targeted read-only record lookup found Naseem Moulden with current student status `On hold`. Requested target state remains academic Graduated, operational Active, off hold, supplemental-training eligible and DMV-test eligible. Do not overwrite until determine canonical hold fields and review audit history.
- Targeted query showed target students have session records on Dec 30; at least one record for a target is Yard/Excused/0 hours. Exact cross-roster reconciliation query remains outstanding. The owner/manager confirmation is authoritative for attendance status, but do not change any historical driving or observation evidence.
- Before any correction, persist a production checkpoint and exact affected-record manifest. Use a narrowly scoped, atomic correction, preserve old values and append audit evidence. Re-query after correction and verify no other students changed.

## Initial acceptance inventory
- Existing route inventory: 199 app files and 43 API route files, plus student/employee surfaces in the shared workspace. Detailed feature-by-feature acceptance matrix is not yet complete.
- P0 deferred checks: canonical attendance eligibility and Dec 30 reconciliation; Naseem status/hold propagation; yard/road concurrency and manual historical training entry; Joshua Harris driving-save reproduction; curriculum/hours reconciliation; graduation/TPR and Nov 2 cohort; finance reconciliation; student portal and PoliSchool actual integration status; authenticated campus/role browser checks.
- No production records were changed during this checkpoint. No new migration was applied.

## Exact continuation order
1. Read current health SHA and workflow 52800794815 result.
2. Finish the specific D1 roster/session query for Greensboro Dec 30 with counts and before statuses only; do not dump full session JSON.
3. Verify current D1 bookmark freshness and create a restricted private manifest before a proposed mutation. Review encryption key and rollback path.
4. Inspect Naseem hold fields, student history, graduation evidence and source-of-truth API. Make the authorized narrow status correction only after evidence and rollback plan are in place.
5. Reconcile Dec 30 attendance from current canonical records and management attestation. Idempotency key by student/date/phase and do not create hours.
6. Execute authenticated isolated acceptance for yard PR #169, then proceed by subsystem with the required acceptance matrix.
7. Update this file after each completed phase; keep issue #187 open until every claim is tested.

- Update: workflow 52800794815 completed successfully on rerun. Production release remains bd0ffe9b17b4079bada9a534d06898ed050129c7. The stable asset/route/anonymous denial verification passed.

## 2026-12-31 implementation checkpoint — independent student lifecycle
- Based the repair branch on production commit `bd0ffe9b17b4079bada9a534d06898ed050129c7`; no production record writes have occurred.
- Added backward-compatible independent `academicStatus`, `operationalStatus`, `holdStatus`, `dmvTestingStatus` and `supplementalTrainingEligible` resolution in `lib/student-lifecycle.ts`. Legacy combined values remain readable; DMV outcomes are not inferred except explicit recorded pass evidence.
- Added manager-only edit controls in Student 360. The server rejects independent lifecycle changes from non-management roles, validates supported values and requires the existing graduation evidence workflow before a new academic graduation assertion. Save readback now verifies all five fields.
- Updated regular attendance eligibility and the Training Center’s source roster: held, inactive, withdrawn and pending-enrollment records are excluded; returning graduates are shown only when scheduled or explicitly added to the attendance roster by an authorized instructor or manager, and a false supplemental-eligibility value blocks participation. Explicit independent fields override legacy combined hold/operational values.
- Added `tests/student-lifecycle-independent.test.mjs`, including a graduated/active/off-hold record retaining 31 session entries and graduation certificate evidence.
- Reviewed the affected role and action routes and refreshed the repository capability inventory and guide-review snapshots. Regenerated the existing manual through the repository guide script and updated its checksum.
- Verification after current changes: focused lifecycle and historical attendance reconciliation tests passed; full `npm test` passed; `npm run build` and `npm run build:cloudflare` passed. Build still reports the existing >500 kB client chunk advisory.
- Commits `29aa0f5a3c2bebd4d6918bd1005f3d40ed999fe4` and `add23723865fbce5089c11698f8828cc808e752d` are pushed on `fix/student-lifecycle-independent-status`; PR #188 targets the current production SHA `bd0ffe9b17b4079bada9a534d06898ed050129c7`. The branch now includes historical presence correction, management audit reason and a manual returning-graduate attendance add control. The initial Cloudflare preview was `Failed / Not deployed` (build ID `c5920988-621b4d11-8999-43f2eb9a2f07`; exact platform log not retrieved). The local Cloudflare build succeeds. No production deployment or record write occurred.
- Read-only production D1 verification: Naseem remains revision 36, legacy `On hold`, all five independent attributes absent, and 31 session entries. One management decision defers Training phase to On hold. No certified evidence or graduation-review payload was found in the queried student evidence fields; therefore the exact owner-approved lifecycle assertion needs an audit reason and must not manufacture certificate/DMV outcome records. The new form/API uses a required management reason.

## Dec 30, 2026 Greensboro reconciliation manifest (read-only; no writes)
- Production showed four current Classroom students, six current Yard students, ten current Road students, and a published rotation revision 2. The published schedule contains five full-day assignments and eight block references.
- Three current Yard records already have 0-hour Excused entries: Amir Jahangir, Andrea Steele, Antonio Royal. Management confirmed only Andrea Steele and Antonio Royal were excused, so Amir's existing Excused entry is the one discrepancy requiring an audited void/correction; do not alter its hours.
- Brandon Brashear already has a presence-only check-in. Other confirmed present classroom/yard students need presence-only records; returning scheduled participants need presence-only records. Manual returning graduates can now be added from Attendance; a manual addition persists as a roster selection in the open view, while actual attendance/training persists only when an authorized record is saved. No arrival/departure time or instructional interval is supplied. No driving/observation hours may be created.
- Added a controlled historical presence reconciliation path to the existing daily attendance interface: manager-only, source note required, saved as a presence record without `checkedAt` or hours. Route now checks campus scope. Regression tests cover management authorization, instructor denial, invalid date, audit fields and no time/credit.
- Naseem Moulden appears in the published Greensboro 2026-12-30 block 14:00–16:00. His existing student record still has 31 sessions. A production correction is pending a deployed workflow and authenticated management save; no record changed.

## Release-gate follow-up — 2026-12-31
- CI run `52910579091` reached build, full automated tests, Cloudflare build and Wrangler dry-run successfully. Its authenticated Signature browser step failed at `tests/student-save-browser.mjs:25`: the legacy test counted 30 profile labels against 24 because the new independent lifecycle fieldset added six labels. This is a test selector mismatch, not a failed status-save assertion.
- Updated that browser test to count only direct profile-grid labels; lifecycle permissions, values and roster behavior continue to be covered by dedicated API/domain tests. Full local `npm test` completed successfully after this test correction. Local production build and Cloudflare build had passed immediately before the test-only selector adjustment.
- Attempted the same browser test locally using the installed Chrome path. Chrome aborted in the sandbox (`SIGABRT`, followed by `kill EPERM`); an escalated retry was not granted within the automatic-review deadline. The repository CI browser runner is the available acceptance environment. No browser test result is claimed from this machine.
- Commit `f1593760fba4c031ae109cb68b91feb97cbeff0a` includes manual add for eligible returning graduates, the manager-only historical presence reconciliation UI/API and tests, updated guide/capability snapshots, PDF regeneration (96 pages), and the student-save browser selector correction.
- PR #188 remains open pending a green rerun of all checks. Production remains `bd0ffe9b17b4079bada9a534d06898ed050129c7`; no production deployment or production record write has happened. Do not merge while CI is failing.
- Follow-up CI run `52911748533` passed build, all tests, Cloudflare build and Wrangler dry-run. The browser suite passed its earlier checks, including the student-save editor after the selector fix, then failed at the unrelated existing `task-first-browser.mjs:20` 320×640 attendance viewport assertion (first button bottom at 651.7 px). The same quality workflow for unchanged production commit `bd0ffe9b17b4079bada9a534d06898ed050129c7` succeeded (run `52800099524`), confirming this is a regression in the current branch rather than an observed baseline failure.
- Added a narrow-screen attendance layout adjustment at `max-width:340px` to compact filters, tabs and board intro while keeping controls and the acceptance assertion intact. This adjustment must pass CI’s authenticated browser run before merge.
