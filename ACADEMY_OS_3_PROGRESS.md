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
