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
- Updated regular attendance eligibility and the Training Center’s source roster: held, inactive, withdrawn and pending-enrollment records are excluded; returning graduates are shown only when scheduled or manually selected, and a false supplemental-eligibility value blocks scheduled return. Explicit independent fields override legacy combined hold/operational values.
- Added `tests/student-lifecycle-independent.test.mjs`, including a graduated/active/off-hold record retaining 31 session entries and graduation certificate evidence.
- Reviewed the affected role and action routes and refreshed the repository capability inventory and guide-review snapshots. The existing manual PDF was preserved; no PDF-only edit was needed.
- Verification after the final source changes: the new lifecycle regression passed; full `npm test` passed (the entire existing suite); `npm run build` passed. Build still reports the existing >500 kB client chunk advisory.
- Not deployed or committed yet. `gh auth status` reports an invalid GitHub token and network DNS failure. The local worktree has a `node_modules` symlink that must be removed before staging.
- Still outstanding: production API/app correction for Naseem, 12/30 attendance reconciliation, authenticated UI acceptance, CI/PR and production deploy; manual-hour, Purple/Green, Joshua Harris and PoliSchool authenticated acceptance; remaining enterprise stabilization workstreams. Existing tests cover portions of truck, road and PoliSchool logic but do not substitute for authenticated production acceptance.
