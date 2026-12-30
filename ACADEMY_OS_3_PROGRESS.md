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

## 2026-12-25 · academy-os-monday-launch · local phase 1

Supersedes the tenant URL question. Tenant supplied privately. Vendor documentation for authorized instructional imports, credentials, corrections and receipts remains outstanding. No remote writes or deployment. GitHub reports PUBLIC. Preserve uncommitted package.json and package-lock.json dependency work. Git metadata read-only here.

- server/index.ts, lib/storage.ts and Dockerfile connect local clock, corrections and payroll routes to additive SQLite tables and provide D1-compatible change counts. Default 127.0.0.1, override ACADEMY_HOST, Docker explicitly listens on all interfaces. server/setup-owner.ts allows npm run setup-owner -- <same-email> --reissue only for active, unactivated local owners. app/independent.tsx and main.tsx improve missing links and defer portal/workspace loading.
- app/student-badge-studio.tsx, app/student-document-center.tsx and tests/roster-import.test.mjs replace numeric example overlaps. No linked identity established. Review history separately.
- app/api/records/route.ts, lib/workspace-access.ts, app/workspace.tsx and app + lib instructor-itinerary files use the signed-in employee ID and confirmed assignments. app/school-dispatch.tsx and lib/training-dispatch.ts add week view, blocks and supplemental graduate scheduling. No student state or hours changed.
- tests/training-dispatch.test.mjs and tests/academy3-browser-smoke.mjs passed locally with fictional users, self clock, isolation, graduate validation, Eastern block transitions, Chrome 390px instructor activation, dispatch and yard, owner notifications and offline shell. Playwright installed outside repo in /private/tmp/academy-browser-tools. Initial full run failed safety-incidents on tied timestamps. lib/safety-incidents.ts and records route now sequence successive reviews and reject competing same-case decisions in a batch. Targeted rerun passed. Test concurrent requests separately.
- Next verify the draft-to-confirmed rotation through actual attendance, measured turns and closeout. See ACADEMY_OS_MASTER_ROADMAP.md for gates and scope.

## 2026-12-25 · academy-os-monday-launch · phases 2–3 · release decision HOLD

- Yard phase — app/yard-rotation.tsx, lib/yard-rotation.ts, app/workspace.tsx, tests/campus-workflows.test.mjs and tests/academy3-browser-smoke.mjs. Server queue timestamps, signed-in instructor selection, wait at refresh and driving totals including zero, confirmed graduate yard slot with truck and instructor matching. Browser persisted an instructor turn. Rule tests cover graduate start and end boundary. Fixes during testing included a mutated fixture and ambiguous browser selectors.
- Review phase — app and lib instructional-outbox files, app/instructor-closeout.tsx, app/workspace.tsx, app/api/records/route.ts and lib/workspace-access.ts. Existing audited records store internal manager review states. No transport, receipt, external ID, vendor retry or successful synchronization. tests/training-dispatch.test.mjs exercises role denial, duplicate rejection, failure, retry, approval, transfer rejection and unactivated owner reissue. app/school-dispatch.tsx, app/workspace-layout.css and browser smoke cover isolated daily/weekly print layout.
- Final local npm run build, npm run build:cloudflare, npm test (81 scripts), git diff --check and Chrome smoke passed. Browser command uses NODE_PATH=/private/tmp/academy-browser-tools/node_modules and ACADEMY_BROWSER_EXECUTABLE pointing to installed Chrome with node tests/academy3-browser-smoke.mjs. Temporary tools are not repository dependencies. Initial JS 201 kB, deferred workspace 1033 kB. Local SQLite additions only. No Worker schema, remote D1, production, vendor, communications, Git commit or branch changes.
- Remaining gates and test limitations are in docs/MONDAY-LAUNCH-READINESS.md. Next implement a synthetic manager rotation acceptance test covering the full-day roster, returning graduate, alternating instructors, truck conflicts, lunch, revision and explicit publication, then bind published confirmations to instructor attendance, observation and daily closeout. Never derive credit from block length.

## 2026-12-25 · academy-os-monday-launch · P0 addendum

Supersedes the prior next action. Read-only scoped production D1 SELECTs checked campus/class membership, active attendance after corrections, closure ranges and audit history. Private manager report delivered outside repository. No production writes, migration, notification, Git commit or deployment. Identity, source attendance, program and closure evidence still required. No student details belong here.

1. lib/cohort-reconciliation.ts, tests/cohort-reconciliation.test.mjs and package.json implement/test the December comparison, transfer split, independent verification inputs, missed days, makeup, holiday and projected completion handling. Production evidence IDs are not inferred from actor names. Missing profile evidence remains unknown.
2. app/rotation-review.tsx, app/school-dispatch.tsx, app/api/records/route.ts, lib/rotation-publication.ts, lib/workspace-access.ts, lib/student-self.ts and lib/instructor-itinerary.ts connect internal publication, roster revision, role checks and draft filtering. Class-to-class transfer guard protects original enrollment and training arrays. Existing record revisions and audit snapshots retained. No new D1 schema. Existing single lesson confirmation remains available before full-day publication.
3. tests/academy3-browser-smoke.mjs and tests/monday-clock.mjs use fictional data and a test-only time offset. Set ACADEMY_MONDAY=1 with existing Chrome smoke environment to replay December 28. Initial synthetic graduate creation was correctly refused by graduation validation. Seeded the historical fixture only in temporary SQLite. Chrome then passed manager publication, revision, withdrawn/duplicate-stale protection, instructor access, yard turn, skills, attendance, observation, road driving, handoff and opening closeout. Attendance and skills use authenticated API requests within the browser test. The manager read-back used the owner session. No physical-device or actual classroom/DMV rehearsal.
4. npm run build, npm run build:cloudflare, npm test (82 scripts), mobile Chrome simulated Monday and git diff --check passed. Launch remains on hold. Next wire independently reviewed attendance evidence and phase-specific approved targets into the manager panel, then verify transfer and withdrawal corrections with synthetic end-to-end tests. Do not change production until separately approved.

## 2026-12-25 · academy-os-monday-launch · expanded production reconciliation

Live D1 schema and scoped SELECTs only. Training history is embedded in student records. Check enrollment class references, free-text cohort labels and reconciliation-source notes together. A nickname was resolved from those sources. Two December enrollments still require independent school records. The two December non-instruction days are confirmed for the affected students. Broader closure scope remains unknown. Manager proposal, evidence, exceptions and deployment checklist delivered in one restricted local report outside Git. No production mutations, vendor traffic, deployment or communications.

Local fixes in lib/returning-training.ts, lib/rotation-publication.ts, lib/training-dispatch.ts, lib/yard-rotation.ts, app/rotation-review.tsx, app/school-dispatch.tsx and app/yard-rotation.tsx treat a post-ceremony returner separately even when the student still has an instructional phase. No graduation or credential rewrite. lib/instructional-outbox.ts and app/instructional-outbox.tsx add a manual comparison of individual effective sessions, including unscheduled entries and stale evidence. tests/graduation-display.test.mjs and tests/academy3-browser-smoke.mjs use fictional records. Local and Cloudflare builds, 82 test scripts, simulated Monday mobile Chrome and git diff --check passed. External transfers disabled.

Next test a signed cohort correction and withdrawal against fictional existing records with revisions, then connect independent evidence to manager review. Before live operation resolve staff account access, shift coverage, current fleet evidence and roster gaps. No private identifiers or report attachments in this repository.

## 2026-12-25 · academy-os-monday-launch · Project Signature review

Pre-design local checkpoint in release-recovery/signature/monday.tar.gz, 395 files, SHA-256 verified. See ACADEMY_OS_DESIGN_SYSTEM.md for recovery and preview. Local-only opt-in via VITE_SIGNATURE=1 on loopback. Final dist, dist-server and dist-worker rebuilt with flag off. No deployment or production data work.

app/signature adds brand assets, licensed photo/fonts, entry, role-aware shell, command, instruction, dossier, session controls and draft scheduling. app/independent.tsx, app/workspace.tsx, app/school-dispatch.tsx, main.tsx and server/index.ts integrate the preview, preserve activation tokens through first render and serve local font/photo MIME types. tests/signature-browser.mjs runs an isolated synthetic staff review. The Git-ignored Signature-Review.html contains 17 verified browser images. No real student data used.

Passed opt-in build and authenticated Chrome activation/login, manager draft move/read-back, dispatch, instructor attendance handoff, viewport checks, notifications, search, Ask Academy, browser history and seven automated accessibility states after correcting accessible names. Default local and Cloudflare builds, 82 scripts and Monday Chrome smoke passed. No new app dependencies. Physical devices, screen readers, outdoor field use, manual accessibility acceptance and brand review remain open. Keep original launch hold. Continue the previously documented P0 evidence and operational work without expanding the visual migration until management reviews the flag.

## 2026-12-25 · academy-os-monday-launch · authorized release candidate
Base 9450646. Verified ignored Monday checkpoint and captured D1 recovery bookmarks. Reviewed schema, bindings and audit guards. Applied scoped data changes outside Git. All nine records and current audit snapshots matched the offline rehearsal. No inferred attendance, credential, exam, road authorization or payroll changes.
Updated app/group-plan, rotation review, records route, Signature flag/shell/surfaces, workspace styles, Cloudflare build, cohort reconciliation, manual outbox, access projection and browser/regression tests. Local build, 82-script chain, Cloudflare build and dry run, authenticated Monday smoke and Signature Chrome checks passed. Larger summary targets and inherited link colors corrected two accessibility findings on the published board. Audit reported zero vulnerabilities.
Next verify GitHub quality, production deployment SHA and access controls. Staff activation and vehicle evidence remain open. No external sends.

## 2026-12-25 • Signature recovery

Pre-change production 230cf03, preceding successful production 113401a. D1 inspected read-only, encrypted export recovered in isolated SQLite with integrity and foreign-key checks. See PRODUCTION_REGRESSION_RECOVERY.md, PROJECT_SIGNATURE_FUNCTIONAL_PARITY.md and MONDAY_LAUNCH_ACCEPTANCE.md. Individual discrepancies retained outside the public repository.

Restored staff navigation, account actions and original controls, added per-user browser workspace preferences, favorites, session recents and independent classroom history. No evidence backfill. Production and Cloudflare builds, 83 scripts, dry run, dependency audit and authenticated synthetic Chrome suites passed locally. All seven staff roles covered for navigation. Live acceptance tracked separately from software and Monday operational readiness.

First release 398e54c verified live in both workspaces against restored classroom histories. Production run 51847991449 passed. Follow-up clarifies the distinction between separately reported time and dated instruction in the two shared panels. Retain the Monday hold pending school evidence and staffing.


## Dec 25 — attendance reconciliation and community outreach
- Preserve the single Signature shell, consent-controlled student portal and instructional-only PoliSchool scope. No historical source totals are converted into fabricated training sessions. Latest student/campus snapshot is shown separately from dated Academy OS evidence through its same as-of date, including in the student-owned portal; category credit and graduation thresholds are unchanged. Instructor projection excludes private source notes.
- Community outreach is a campus-scoped calendar of proposals with individually authenticated staff responses, not organizer registrations or approved shifts. Greensboro daily discovery uses bounded allowlisted organizer pages, rejects incomplete/nonlocal/cancelled structured listings, records actual retrieval outcomes, and deduplicates dated proposals. Four organizer-sourced initial January opportunities are imported as proposals; earlier FMCSA conversation's exact list was not retrievable. Management can add additional sourced events manually.
- New SQLite regression covers source-date comparison, category isolation, structured date and geography validation, deduplication, campus isolation and audited RSVP updates. No destructive migration or training data changes. Production and role walkthrough still require verification.


## Dec 25 — School Calendar rotation integration
- School Calendar reads the existing published rotation-day records directly, including December 28–31, with separate supplemental two-hour slots and regular-group windows. Show published student roster, proposed instructor coverage, confirmation or conditional status, and suppress confirmed campus closures. No duplicate calendar records, attendance or driving credit.
- Instructor calendar access is limited to their authorized campus and remains read-only for notices/closures; existing roster access is not expanded to student portal or public calendar exports. Signature sidebar exposes the calendar directly. Regression coverage includes latest revision, drafts, closure, cross-campus names and actual instructor navigation/readback.


### Published rotation board / calendar parity
- Rotation board time columns now derive the same published roster, statuses and coverage as School Calendar, without creating individual lessons or recording attendance. Full-day roster appears in each applicable column; individual lesson drafts remain movable separately. Shared latest-revision and closure selection also applies to student schedule windows and the group plan. Staff can navigate directly between both views on the selected campus/date.

### Project Academy One — unified operational release candidate
- Preserve Signature and canonical records, calendar, payroll, student documents and other existing modules. Add the Academy One surface to existing role/campus scope, with nine staff views (Command, evidence-backed Intelligence, Digital Log, Success, Fleet, Connect, Career, Guardian, Executive) and student tabs for logging, verified journey milestones/personal goals, private inbox, schedule receipt, and career tracking.
- Timers use server timestamps; only reviewed, conflict-free actual activity can route into existing append-only official attendance validation. Pending or out-of-scope records never count; require matching confirmed supervised lesson / vehicle safety check for yard and road. Do not auto-certify ELDT, regulatory readiness, night-driving hours or employment.
- Career opportunities require active campus employer records and school publication. Optional graduate contact release shares only their name, school email, and program after named-employer consent plus management review; revocation blocks future access. Employer accounts reuse existing consent-controlled login; no new hires or employer claims were fabricated.
- QR labels contain authenticated equipment deep-links only. Staff and student messages are in-app, no unauthorized external delivery. Campus dashboard includes optional aggregate TV mode. Existing PWA remains; OS-level background push and passkey/biometric authentication require a separate secure provisioning/verification project. AI drafting reuses the configured provider for approved anonymous aggregate inputs, while evidence queries stay local.
- Tests cover authenticated self-service, instructor review via guarded records route, campus/privacy isolation, employer listing approval, and manager/instructor/student rendering. Production acceptance is contingent on quality gate and release validation.


## Academy Enterprise — administrative and growth expansion
- One Signature shell with ten role-scoped departments and direct links to established school operations. The instructional and student portal routes remain unchanged.
- Enrollment 360 uses persistent canonical student/application records, duplicate review, a ten-step saved workflow, verified original file evidence, active class capacity, and management-only final approval. Draft profiles reserve no seats and record no instruction; approval creates orientation, clearance, portal-consent and billing-review tasks. No payment, clearance, consent, or instructional evidence is fabricated.
- Department work queues support source-linked research, recruiting, outreach, campaign QR destinations, registrar review, finance planning, front office and management HR/executive review. All changes are audited in the existing campus-scoped records system.
- External campaign attribution is manual until public-site analytics integration is authorized. Research collection and automated side effects use existing approved systems or explicit review; no new automatic external contact, financial transaction or policy modification is enabled. PoliSchool administrative migration is not authorized.

## Historical academic reconciliation · Greensboro

Recovered the graduation branch through d33c08a on top of production increment 5ff3078. The earlier health response reported development. A matching public entry asset alone cannot verify server identity. Release the combined code through the production workflow with the merge SHA.

Read-only audit found one manager-confirmed historical course record covering the eleven requested profiles, existing individual final records and sign-offs, and separate ceremony recognition. A prior reconciliation already exists in the audit log. Do not seed duplicate attempts, reconstruct exams, turn a course average into a final grade, infer TPR delivery or copy ceremony recognition into a graduation certificate. No student writes, bulk corrections or schema migrations in this release. A D1 Time Travel bookmark and pre-release integrity comparison were checked. Keep evidence records on rollback.

The portal query omitted cohort history and ceremony records even though its display code referenced them. Student projections now include only the matched student's historical summary. Review original scored finals in Grades. The instructor must sign separately after the usual hour and result checks. Use the existing Graduation tab to review source material, attach the original and log an independently verified historical event. A school certificate can coexist with a supplemental training phase. Existing graduates may retain their stage during unrelated edits without dispensing with new graduation checks.

The application still requires original evidence for missing training categories, proficiency evaluations, examination results, license issuance and TPR receipts. Outstanding items are reviewed per student. No roster names, identifiers, attachment contents or scores are included in this project log. See the release PR for test and deployment evidence.

Historical review deployed via PR #153 at 86e4ddeab2aeb6db2f6688d6d68cf1b8e513f4d0 in Actions 52051376595. Two production checks confirmed the release identity, six matched assets, 17 public entries, five anonymous denials and eight unchanged database indicators. Follow-up adds a guided manager shortcut to this same evidence review. Authenticated mutations tested only with fictional local records.

## Mobile maintenance checkpoint · 2026-12-27

Production baseline 080c646b8e2fc678f6fec14d2cf3106768ade366, workflow run 52057015018. The shared header now reserves safe areas and 44 px controls. On phones tap Navigation, then the department name or adjacent arrow. All tools opens the authorized categories. The bell opens notifications. See the Live User Guide for recovery steps.

The release gate exercises a fictional Campus Manager with touch emulation and safe-area insets at 320, 375, 390, 414 and 430 px. Real iPhone Safari and Home Screen verification remain a field check. No migration or change to student evidence. Preserve the prior deployment and D1 checkpoint. See the mobile stabilization pull request for deployment evidence and outstanding limitations.

## 2026-12-27 · Task-first maintenance

Take Attendance now starts with the daily roster in the authorized campus scope. Choose the date, group and location, mark actual attendance, review the instructor and times, then save. Scheduled windows are informational only. Use History & reports for the original records and corrections. Other training tools remain in the workspace selector. Phone users can open Academy One from the header.

[Audit and fictional before/after captures](docs/task-first/README.md) cover the staff inventory. The release gate checks search, review, actual persisted duration and navigation to enrollment. Production rollback baseline is 1af6be7ecf8093c80e0f5cd60abcc4e9b53cb919. No new migration. Production evidence belongs to the associated pull request.

### Attendance review · 2026-12-27

Daily net entry, weekly review and individual history reuse student sessions. See [attendance field comparison](docs/ATTENDANCE-MAPPING.md) for evidence rules and pending authenticated PoliSchool review. No external write or migration. Release evidence belongs with the attendance-workflow PR.

## 2026-12-29 · Yard Turns P0 recovery checkpoint

Recovered the Yard Turns worktree at production baseline 3ce729b6cb719d491fb71abd5554839307562ccb. Restored dependency access by linking the isolated checkout to the existing nexus-work node_modules. Vite 8.4.6 and the full production build succeeded without changing package manifests or lockfiles.

Current unmerged branch fix/yard-turns-operations adds campus-scoped students from today’s Planned or Confirmed Yard training assignments, scheduled-arrival visibility, import action with source assignment IDs for idempotence, searchable manual Add Student action, and Sync Rotation using the existing saveMany server persistence path. Queue creation records no attendance and no training hours. Regular-yard and approved supplemental students remain eligible through the existing eligibility functions. All active campus vehicles remain dynamically sourced from ready fleet records.

Focused campus-workflows test passed. Browser acceptance is currently running against a local synthetic database. Full npm test was started after refreshing the live-guide review metadata and master capability inventory. No production record was read or changed for this patch. No push, merge or deployment has occurred yet. Remaining: resolve test results; add import/manual persistence and duplicate coverage; verify route-level role and campus constraints; validate multi-truck independent active sessions; commit and PR; pass protected CI; merge and verify Cloudflare production SHA and live Yard Turns browser behavior. Do not call this feature deployed until then.

## 2026-12-29 · Targeted Yard Turns repair

Dependency recovery used the already-installed `nexus-work/node_modules` from this repository. Vite 8.4.6 confirmed. No lockfile or dependency version changes. `npm run build` passed. Regenerated the 96-page user manual and checksum with `node scripts/master-directory.mjs --pdf`; `--check` passed. `node tests/campus-workflows.test.mjs` passed. Added and ran `tests/yard-turns-operations.test.mjs`: Greensboro scoped regular student and confirmed supplemental graduate eligibility, authorized instructor, foreign-campus rejection, duplicate rejection and visible manual/import/sync controls passed. Added the focused test to `npm test`.

The manual repair uses existing `training-assignments`, `yard-turns`, fleet and role policies. Planned/confirmed same-day Yard assignments appear in arrivals. Import writes only queue entries linked by `trainingAssignmentId`; repeat imports are suppressed. Add Student writes a single queue record, never attendance or training hours. Existing supplemental-trained graduate eligibility is retained. Sync invokes the established server-backed refresh.

Browser smoke was attempted with bounded waits. It failed before reaching Yard Turns while waiting for the unrelated Teaching Today region. Do not treat that as a Yard failure or as a passed UI acceptance. Broad `npm test` is running; record final result below. No production deployment yet. The production release must pass PR checks and the established Cloudflare workflow. Multi-truck concurrent sessions, timers, drag/drop and full operational integrations remain outside this immediate patch.

## 2026-12-29 · Yard and road parallel operations

Added a dated completed-turn history and management-only `Edit actual time` correction with campus-local clock parsing, stored before/after timestamps, minutes, reviewer, reason and existing revision guard. Yard turn corrections update operational minutes, not attendance credit. Added a road-group entry panel inside Yard Turns; choose the actual road instructor and truck separately, select the students who actually rode, and save one completed interval for one student driver and separate observation for all other selected participants. Entries append to the existing student attendance history; no automatic training credit from scheduled blocks or yard timers. Server enforces campus/student/role scope, one driver, actual completed interval, no duplicated group, and conflicts with yard turns, existing student evidence and Digital Logs. Corrections to road time remain in Attendance. No schema change is needed. Targeted synthetic tests cover concurrent independent yard and road truck activity, corrections, role and conflict checks. Release and authenticated campus acceptance pending the established quality and production workflows.

## 2026-12-29 · Live truck rosters and simultaneous yard/road command

The follow-up to release e5fa71d addresses the reported missing two-truck display and inability to select students. The existing Yard Turns screen now has independent campus-scoped truck cards with editable roster, Yard/Road selection, instructor, scheduled-student selection, operational Start/End status, and links that prefill the actual yard or road recording form. A roster does not create attendance or credits: students who cannot yet receive training credit are visible with a reason. Active assignments and registered yard turns prevent conflicting use of the same student, truck or instructor; revision and role guards apply to roster writes. The scheduled import now uses a recognized maneuver and participation type, respects the selected truck and instructor, and deduplicates students. Road entries remain one actual driver per completed interval with separate observation. No D1 migration or production student edits. Authenticated local API regression passed for two simultaneous active rosters, four road students, cross-account refresh, unauthorized writes, conflicts, stale revisions, original time corrections and preserved student hours. Release gate and production acceptance follow the established pipeline; the new board is not considered deployed before the release verification.

## 2026-12-29 · Yard Turns overview usability

Follow-up to production release 276b549: separate the operational overview from data entry. Active Yard and Road cards show instructor, assigned students, current yard timer/queue and completed turn count, or the last saved actual road interval. Available and ended trucks are grouped in a compact expandable section; edit controls are hidden until requested. Manage yard turns and Record road interval open scoped workspaces without hiding the active truck summary. The Overview, All yard turns, Road log, History & corrections, Arrivals and Daily update controls preserve existing functions. No data migration or changes to the server-side records/eligibility rules. Synthetic authenticated API tests and production build passed; browser layout/selection acceptance and release verification follow the normal pipeline.

The overview patch passed the pull request gate and merged at 513e9e9. Main's independent browser gate failed in the unrelated student-save tuition assertion: the preceding invoice smoke test implicitly selected s11, adding a synthetic 2,111-cent charge to that test's 300,000-cent tuition fixture. The invoice test now explicitly selects s7 so its own ledger and invoice assertions remain intact while the later s11 test still expects exactly 300,000 cents. No assertions were suppressed and no production finance code or data changed. The layout remains undeployed until the corrected gate and normal production release succeed.

## 2026-12-29 · PoliSchool instructional exchange

Classroom remains PoliSchool's source; Academy OS records yard/road attendance, turns, evaluations and instructional notes. Daily review now provides a campus-management-only reviewed normalized classroom CSV import and separate field attendance, evidence and combined dated hours exports. The records API enforces source ID uniqueness, existing student/instructor scope, real dates and net hours, overlapping evidence checks, source history, role and revision permissions. It appends to existing attendance, preserving corrections and cumulative historical balance policies. Operational yard minutes do not create training credit. No schema migration, vendor writes or production student changes. The exchange is not native PoliSchool integration: authenticated tenant mapping, supported vendor transport, corrections and receipts remain external prerequisites. See docs/ATTENDANCE-MAPPING.md. Focused unit and authenticated API regression passed locally; the isolated authenticated browser also passed preview, saving, repeat import detection, refresh and real CSV download. Production release evidence pending established quality gate.

## 2026-12-29 · Instruction workflow and all-cohort hours review

Restored direct per-student maneuver start/end and coaching notes on active Yard trucks, road driver selection and road coaching notes on active Road trucks, and a focused My instruction page. Daily review now lists individual saved attendance, operational yard minutes, evaluations, truck assignments and notes with a downloadable detailed record without double-credit. Extended source hours review from November 2 to all scoped cohorts; managers can allocate supported dates or correct an existing activity and interval with preserved original history and server-validated paired void/replacement. Focused unit and authenticated API tests passed. Existing source data remains immutable; no vendor write or direct synchronization. Separately, authenticated production UI verified new cohort profiles, dated classroom attendance imports and source comparison updates; student details are deliberately not placed in this repository. Full build, automated suite, Cloudflare build and dry-run passed. Authenticated browser review and normal release gate/production verification pending.

## 2026-12-29 · Focused truck management and student daily duty logs

PR #175 merged at 27c7384; main quality workflow 52631332338 and production release 52631884723 passed. Authenticated production confirmed the previous truck board opened the yard workspace below the overview and the planned Daycab roster had zero students. This follow-up makes Manage yard turns a focused, clearly titled truck workspace, fixes manager instructor selection, and opens roster assignment for planned trucks. The student daily log offers campus-scoped check-in evidence without posting future instructional credit, a schedule timeline, and audited replacement of one attendance entry with multiple actual activity intervals. Greensboro full-day schedule changes to noon–1 lunch effective 12/29; supplemental windows and past published dates are preserved. Actual activity requires time, instructor, category and source; driving requires vehicle and conflicts are checked. No production student session is changed by the code deployment. Source verification read-only. Release validation pending.

### 2026-12-29 · Student roster source attendance display
The student list previously labelled locally documented activity as “hrs recorded” while Student 360 separately showed the larger PoliSchool credited attendance snapshot. The roster now presents the exact latest campus-matched PoliSchool source total and as-of date alongside documented Academy OS hours, or explicitly marks the source as unverified. These quantities are not additive: preserve dated instruction, excused credits, and category reconciliation; do not infer maneuvers or driving from external credited hours. When a vendor report includes future-week credits, keep the exact displayed totals separately from verified cutoff totals; only cutoff balances participate in historical allocation safeguards. No student records are changed by this display patch. Source snapshots require separately reviewed source evidence.

### 2026-12-29 · Graduate road evidence review
Added a manager-only graduate/ceremony filter and pending-evidence draft queue in Training Hours, including a batch action for missing road driving and highway-observation evidence. Drafts initially contain categories only, never inferred dates, timestamps, equipment, instructors, or hours. Owners/campus managers may save immutable evidence drafts and post only individually confirmed original-evidence allocations, retaining existing source ceiling, campus permissions, seat/instructor conflict checks and original-session correction history. Server rejects unauthorized draft access, altered submitted draft evidence, duplicate posts and unconfirmed hours. Source attendance remains independent. Existing production reconciliation notes and confirmed closure records are preserved; no historical student sessions fabricated or auto-certified. Local focused authenticated API checks passed; full release checks pending.
The existing printable PDF was retained: independently compared the baseline and updated generator's actual printable inputs (manuals, pages, detail, sample) and verified identical SHA-256 a1bf1ff2a5480ebb554a79d3240e581845d8796efb87171aa0cffc8c044f811e. Only the unprinted JSX inventory count changed, so the comprehensive inventory fingerprint was refreshed without changing the PDF bytes or suppressing the release check.

### Historical paper-record migration — 2026-12-29
- Add manager/owner bulk cohort paper summaries: one cumulative row per student, actual source reference, historical cutoff, explicit category totals, and batch review. No inferred times or synthetic sessions; no records populated automatically.
- The latest approved paper summary supersedes prior versions; history stays immutable. Student 360 and printable training evidence distinguish paper totals, overlapping dated attendance for comparison, and later dated attendance. Graduation/TPR and timed driver-seat verification stay unchanged.
- Scope: campus isolation, role checks, no duplicate snapshots, night hours subset, and source review required. Production deployment and live verification pending quality gates.
- Local authenticated synthetic regression: batch approval, immutable revisions, role/campus denial, missing/invalid hours and night subset validation, separate dated-vs-paper time, and unchanged sessions passed. The existing printed manual content is unchanged (identical printable source hash and PDF bytes); regenerated machine inventory and refreshed its content fingerprint. In-app instructions and guide release note describe the new workflow.

### Federal-style school driver log (December 29, 2026)
- Replace training-activity lanes with a 24-hour duty-status graph: Off Duty, Sleeper Berth, Driving, On Duty (Not Driving), quarter-hour ticks, totals, remarks and signature fields. Same presentation in student daily log and printable daily/cohort logs, including blank and fictional example forms.
- Only explicit recorded times populate the graph; planned schedule is clearly separate. Unclassified, overlapping and unsited break time remains unknown, and existing credit is unchanged. Reviewed off-duty/sleeper intervals are separate non-credit, role/campus-scoped records with source and audited revisions. Design follows the FMCSA public driver log example for school training, not a certified federal ELD/RODS.
- Release checks and deployment to be verified through established workflow.

### Daily duty timeline visibility (December 29, 2026)
- Draw recorded attendance/activity intervals and completed campus-scoped yard timers automatically on the 24-hour graph and PDF; do not award duplicate attendance. Contradictory statuses are flagged, and timer evidence can refine broad yard instruction.
- Display the saved daily duty schedule, published group plan, or applicable weekday timetable on attended days as a dashed guide wherever actual times are missing, including older cohorts. Unverified schedule is never counted as recorded duty or training; no default overnight rest is assumed. Show timer activity, equipment, instructor and notes. No production student data changed.
- Targeted and release verification through the existing quality and Cloudflare workflows.

### Continuous midnight-to-midnight duty timeline
- Connect the complete 24-hour display, including vertical transitions between actual activity, dashed schedule guidance and a clearly separate dotted unrecorded-time rail. Actual recorded status totals retain their existing meaning; the rail never implies off duty, sleeper berth, driving, attendance or training credit.
- Daily log and printable packet share the same display logic. Fully documented days use only the four duty rows, with no unrecorded rail. Blank printable forms remain blank.
- No student records modified. Verify targeted, full quality and production release.


### December 30 — classroom check-in and flexible truck assignments
- Separate current-day individual and roster presence from completed-hour submissions; preserve instructor review, actual-time entry, source records and no duplicate credit.
- Use confirmed published supplemental group windows for both yard and road; conditional or unconfirmed groups and out-of-window road credit remain blocked. Individually confirmed lessons still require the matching truck/instructor/phase or a confirmed published group authorization.
- Management can transfer students atomically from an active truck into another one after active turns finish; waiting turns for moved students are cancelled on confirmation, remaining students keep operating, and prior logs are unchanged. Track server-authoritative time of joining each active roster to distinguish transfers from simultaneous assignments. Fleet-ready trucks continue to appear dynamically.
- Build and focused yard/field authenticated API tests passed locally using synthetic records, including an independent third truck. No production attendance, assignments or hour totals altered. Browser/quality/deployment verification follows established release workflow.


### December 30 — one-action truck activity switch
- Active fleet cards now offer Switch Activity to Yard/Road; same instructor, roster and membership timestamps remain assigned. The server records the activity boundary and transition history, clears the old road-driver selection, and blocks active yard-turn conflicts and concurrent/stale changes. Existing queued yard turns remain for later; completed driving, observations and maneuvers are unchanged. No hours are credited by the switch.
- Authenticated API coverage passes both directions, rejection of unconfirmed switches and instructor/roster alterations, blocking active yard turns, stale revision denial, and separate truck/student history preservation. Added browser coverage for overview and focused truck workspace. Release through the established quality and Cloudflare workflow.
