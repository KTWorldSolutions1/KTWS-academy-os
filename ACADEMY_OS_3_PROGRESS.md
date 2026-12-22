# Academy OS 3.0 progress

Updated December 20, 2026 (America/New_York). Resume here; preserve existing features and production evidence.

## Current implementation stage
Campus Intelligence core implemented and tested locally; publish and verify this stage next. Main verified deployed release before this stage: `96f0ca38ff142396221d475c0351a1c8bf3fdeaf`.

## Completed and production verified
- Repository and existing GitHub-to-Cloudflare deployment access verified. Production changes require a pre-change D1 Time Travel bookmark and recovery artifact; no database restore has been tested.
- November 2 Greensboro cohort: all 11 ceremony recognition entries verified with one atomic audit event, ceremony date December 18, 2026. No changes to individual ceremony attendance, instructional hours, course completion, federal certifications or CDL records. Students remain in their existing training workflows. Saved surname variance preserved and flagged for identity review.
- Recognition, instructional completion, remaining training, theory, BTW, TPR, testing, CDL and post-graduation statuses displayed separately. Missing evidence remains unknown; no automatic certification.
- PWA manifest, branded icons, standalone display, install guidance, connection indicator and controlled service-worker updates. Only public offline/brand files cached; private API/app HTML excluded. Logout requires successful server revocation before redirect.
- In-app notifications: private inbox, unread count/read states, history, deep links, category preferences, timezone and quiet hours. Sources connected: new inquiries, employee assignments/overdue assignments, out-of-service equipment. Current role/campus/assignment access rechecked when reading history; duplicate suppression and sync throttle.
- Owner browser sign-in and live Notifications settings verified. No preferences changed.

## Current stage implementation
- Persistent six-section Campus Intelligence briefings, daily 6 AM campus-local schedule with DST and missed-run catch-up; Greensboro enabled by default, other campuses opt in.
- Manual generation/refresh, saved daily history, audited revisions, manager-only campus settings. Existing Writing Help preserved.
- Bounded hourly retrieval of three allowlisted official sources with one retry, change comparison and honest failure reporting. Retrieved/changed content is never treated as a verified legal development. No automatic urgent regulatory announcements.
- Rules-based campus metrics from saved scoped records; supplemental training exercises and management priorities. Unknown capacity/revenue/eligibility remain unknown. No student data sent to external sources.
- Briefing category connected to existing private notification inbox. Existing user preferences preserved.
- Concurrent stale briefing writes cannot append false audit snapshots. Intelligence scheduler errors do not prevent existing scheduled reviews.

## Database migrations
Additive only; no destructive changes:
1. `academy_ceremony_recognition_audit` trigger, immutable `ceremony-recognition` record in existing records/audit tables (APPLIED).
2. `academy_notification_preferences`, `academy_notifications`, `academy_notification_sync` (APPLIED).
3. `academy_source_checks` plus recent-source index; `academy_intelligence_settings` (CURRENT STAGE, not yet production verified). Briefings reuse existing records/audit tables.

## Modified files in current stage
`lib/campus-intelligence.ts`, `app/api/campus-intelligence/route.ts`, `app/campus-intelligence.tsx`, `app/workspace.tsx`, `lib/notifications.ts`, `lib/roles.ts`, `lib/simple-navigation.ts`, `lib/workspace-access.ts`, `lib/storage.ts`, `server/index.ts`, `cloudflare/worker.ts`, `cloudflare/schema.sql`, `cloudflare/wrangler.jsonc`, `tests/campus-intelligence.test.mjs`, `package.json`, `.github/workflows/academy-production.yml`, this file.

## Tests and deployment
- Previous production run `50683168062` succeeded; recovery checkpoint saved; 11 recognition entries plus atomic audit independently verified by deployment script. Public health endpoint independently reports `96f0ca38ff142396221d475c0351a1c8bf3fdeaf`.
- Current stage: application build, full npm test suite (including new source/DST/dedup/audit-race/campus API tests), Cloudflare build, Wrangler deploy dry-run and whitespace checks passed locally.
- New deployment smoke gates also require anonymous denial for Notifications and Campus Intelligence APIs.
- Automated local browser script blocked: Chromium launcher has no installed browser binary. Physical iOS/Android installation, camera, biometrics and push tests NOT passed or claimed.

## Pending features and genuine external blockers
- Push delivery/VAPID integration, retry receipts and supported physical-device tests; student notification support and remaining categories.
- Approved North Carolina curriculum/approval documentation needed before changing program-hour requirements. Available curriculum PDF is a proposal, not proof of approval. No legal thresholds changed.
- Full regulatory coverage, verified findings/publication/effective dates and urgent alerts; verified external enrollment opportunities and richer intelligence comparison/action workflows.
- Shift-aware staff assignment approvals/evidence/PDFs; management exceptions; fleet clearance, verified capacity, student duty logs/receipts/interventions.
- Enrollment readiness/permit clinic, integrated partnerships and consented career/ambassador workflows; permission-aware Academy AI; remaining role-specific mobile UX.
- `OPENAI_API_KEY`, `TWILIO_AUTH_TOKEN`, `RESEND_API_KEY` are absent in production (presence checked only). Do not invent credentials or activate paid services.
- Existing `STUDENT_PORTAL_ENABLED=false` and `SCHOOL_FILE_UPLOADS_ENABLED=false` preserved; secure activation/regression checks pending.
- Direct Cloudflare credentials unavailable in shell; existing authenticated GitHub production workflow is usable. No owner action needed for that deployment route.

## Rollback
Baseline before Academy OS 3: `b9a2cfb8c779f53fc286e3c51fc2b172f115fb0d`. Last known-good pre-intelligence release: `96f0ca38ff142396221d475c0351a1c8bf3fdeaf`.
Prefer code rollback or audited forward correction. Leave additive schema/history intact. Production workflow stores D1 recovery bookmark in release artifact, retention seven days; database recovery window depends on existing Cloudflare plan. Never automatically restore the database: doing so may overwrite newer legitimate records. No destructive restore test performed. Disable campus briefing settings to stop daily generation; revert cron/code for complete monitoring rollback.

## Exact next implementation action
Publish this tested Campus Intelligence stage through existing GitHub deployment. Verify quality and production jobs, pre-change recovery, public release SHA, anonymous API denial, signed-in six-section generation/history and existing ceremony recognition. Update this file with actual production outcome. Then continue shift-aware recommendation-to-task workflow using existing staff shifts, availability, tasks and audit history; do not assume named staff availability.

## Graduation display and historical theory correction (current stage)
- Campus Intelligence release `40b2943eff284de5c1a58ce7466f59adf8aa5107` is deployed; production run `50684149869` succeeded. Public release SHA independently verified. Signed-in browser confirms a persisted six-section Greensboro briefing, local-time scheduler catch-up and history. All three current source retrievals show Failed / Monitoring incomplete; do not claim successful regulatory monitoring. Investigate external retrieval failures separately.
- User reported recognized students still appeared only as Road/Yard. Main Student List, profile heading, dashboard student badges and Graduated filter now include ceremony recognition while retaining the underlying training status and attendance eligibility.
- User explicitly confirmed every cohort member earned a 90% theory average and reported six practice tests in General Knowledge, Air Brakes and Combination Vehicles per student. New immutable `theory-history` record stores 90% Satisfactory as a historical COURSE AVERAGE, not a fabricated final-exam score. Individual dates and answer sheets were not supplied. No final score, theory sign-off, hours or federal submission is inferred.
- Added atomic `academy_theory_history_audit` trigger and guarded/idempotent `scripts/academy3-theory-history.mjs`; maps only the previously verified 11-person recognition roster. Production outcome pending this release.
- Student profile and training gradebook display the historical average and practice-test history. Existing assessment records preserved.
- Assessment builder now generates a theory assessment draft from the existing active campus question banks. Instructor review of accuracy and program-topic coverage required before publishing. Missing reviewed questions produce an explicit blocker; no vendor questions or answers invented/copied.
- Full build and complete npm suite passed, including graduation filter/status preservation, historical grade audit/no inferred certification, and campus-bank draft generation. Cloudflare build, Wrangler dry-run and whitespace checks passed.
- Modified this stage: workspace/training UI, historical-theory library/component, ceremony display helpers, quiz generator, workspace-access, D1/local schema, cohort script export and new theory migration, production workflow, tests/package and this file.
- In-progress recommendation-to-assignment work safely preserved in git stash `academy3-intelligence-actions-in-progress-before-graduation-display-fix`; build passed before interruption, but functional tests are still required. Do not deploy the stash as verified.

## Exact next action (supersedes earlier entry)
Publish and verify graduation-display/historical-theory release. Inspect migration result for all 11 historical averages and atomic audit; independently confirm public SHA, signed-in Graduated filter and profile grade. Then restore the saved assignment-workflow stash, reconcile schema/workspace-access changes, add meaningful authorization/concurrency/shift tests, and continue that stage. Actual final-assessment scores and instructor completion review remain separate from the owner-confirmed historical course average.

## Verified graduation/theory release and resumed assignment stage
- Production `fc735a6fb3dd5fa57f84f14e52e9c79b5ed4a5f5`, run `50729201885`, independently verified by public SHA and authenticated UI. Migration verified 11 historical averages at 90% and one atomic history audit; ceremony rerun verified without duplicates.
- Signed-in Student List Graduated filter displays exactly 11 entries with “Graduated — ceremony recognized” and original Road/Yard training labels. Opened profile displays “Theory grade: 90% — Satisfactory” and six practices in each of the three subjects. Final-exam/instructor/TPR gates remain unchanged.
- Source monitoring is currently failing retrieval; saved briefing displays failures honestly. Full regulatory intelligence is not verified.
- Restored prior assignment-workflow stash and resolved additive schema/storage conflicts. New recommendation actions use saved briefing priorities, approved shifts, active campus employees, availability checks, conflict checks and explicit paid-work confirmation. No assumed staff schedules or off-duty assignments.
- Implement/Assign/Schedule create a single existing task. Request approval/Dismiss/Save remain review actions. Employee evidence submission, supervisor approve/return/cancel and optimistic concurrency use existing records/audit. General record edits cannot bypass managed-task review. Other employees receive no completion-evidence content through generic record projection.
- Integrated into Campus Intelligence and existing Team Assignments. Active staff suggestions are computed from saved approved shifts and checked again on save. No production tasks created merely to test.
- New additive `academy_intelligence_actions` table (pending deployment). No student, payroll, certification or fleet-clearance updates.
- Full npm suite, app build, Cloudflare build and deploy dry-run passed for the assignment workflow. Tests cover campus/employee access, inactive/off-duty/unavailable/conflicting staff, duplicate prevention, paid-time confirmation, immutable approval path and audited employee submission. Student 360 headings also clarified to distinguish training from ceremony recognition.
- Remaining assignment scope: reassign/recurrence, downloadable PDF sheets and deeper daily auto-proposals. Current stage is a controlled recommendation-to-task workflow, not the entire employee-accountability roadmap.

## Exact next action
Publish tested recommendation-to-task stage; verify production build, anonymous API denial and signed-in recommendation UI. Update deployment status here. Then investigate official-source retrieval failures and continue remaining assignment capabilities; do not restart implemented graduation, historical-theory, PWA, notifications or daily-briefing foundations.

## December 22 scope decision — instructional pilot with PoliSchool
Owner states Academy OS instruction-side use has school approval (yard attendance and performance) conditional on feeding records to PoliSchool. Administrative replacement and historical-file migration are ON HOLD. Do not resume admin migration or expand its rollout without renewed direction.

- Recommendation-to-task release `113401aa267643e6de1fc177532c704640fed067`: production workflow `50729657247` completed successfully. Independent signed-in verification of that release's new action UI remains pending; no production assignments fabricated for testing.
- Immediate next objective: connect existing instructional records to the school's existing PoliSchool enrollment/course records. PoliSchool remains authoritative for admissions, administration, billing and historical files. Preserve Academy OS's detailed actual-driving/observation/performance evidence; never relabel combined lab hours as actual driving.
- Official vendor reviewed: https://polischool.net/faqs/ and https://polischool.net/student-information-system/. Public documentation describes LearnDash/Moodle integrations and general CSV import. It does NOT establish a documented arbitrary third-party attendance/grade write API or a supported recurring attendance import schema. Do not claim otherwise.
- No PoliSchool plugin found in available tools or plugin directory. School-specific login URL requested from owner; not yet supplied. No credentials requested in chat, no account access, remote writes, automated browser posting, paid integration or student transfers attempted.
- Existing integration catalog's PoliSchool item refers to https://www.polis.school/ (wrong vendor URL for this product) and admissions migration. Correct to https://polischool.net/ and instructional-only scope when implementing the reviewed connector; no need to publish a separate speculative production release.
- Required before a real adapter: exact tenant URL; supported write API or attendance/performance import specification; existing school/course/student identifiers; permissions; correction/update versus append rules; duplicate/idempotency behavior; acknowledgments and read-back verification. Determine whether qualitative skills assessments are supported separately from numeric grades.
- Synchronization boundary: explicit student/course identity mappings, instructor-verified source events, retained timestamps and time-zone/category distinctions, persistent delivery and correction history, retry only with duplicate protection, conflicts queued for management review. Never mark an export or an HTTP request as successfully reconciled without a destination receipt/read-back.
- If no supported external write path exists, obtain vendor integration support or use a clearly labelled manual reconciliation workflow; do not advertise one-entry automatic synchronization. Do not install an LMS intermediary merely to bypass a missing API or incur additional costs.

## Exact next action — supersedes previous roadmap actions
Obtain the school's exact PoliSchool login URL from the pending question; inspect authorized integration/import settings and vendor specifications. Then implement/test the supported instructional adapter against fictional/test records before any approved production pilot. Keep all administrative migration work paused. The existing graduation recognition and 90% historical theory averages remain preserved; do not rewrite them as final-exam scores or federal certifications.
