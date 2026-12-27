# Academy Nexus and Apex implementation log

Production baseline [4a31d0c](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51879393958) matched the health endpoint and main. Worktree branch `academy-nexus-apex` preserves the previous checkout and its local acceptance notes. No new sidebar destination or shell. All rows remain unreleased. “Baseline” means the named existing code is available for reuse and has not passed acceptance for the expanded scope.

|ID and status|Reuse and frontend|Database and backend|Integration and tests|Outstanding work|
|---|---|---|---|---|
|N01 Partial|Signature Day queue|Read existing records|Tasks, appointments and department work. Unit pass|Verify all role landing pages and synchronize review outcomes|
|N02 Partial|Dossier Journey timeline|Read authorized linked records|Billing GET, messages, sessions, documents, testing and dated graduation. Role tests pass|Reconcile placement dates, imported history and additional event sources|
|N03 Baseline|Academy One timer, instructional outbox, safety desk|Existing review storage|No new capture test|Dictation, offline protection, replay and duplicate-credit review|
|N04 Partial|Recruiting follow-up and no-show queue|Read appointments and leads|Recovery ordering and isolation tests pass|Screening, attribution and pipeline forecast|
|N05 Partial|Registrar approval requests|Existing audited work payload with reason and category|API tests pass for independent review, self-approval denial, campus scope and closed decisions|Configurable routing and escalation|
|N06 Partial|Enrollment 360 window calculator|No writes|Shift, rotation, vehicle and closure checks pass|Cohort demand, remaining required hours, breaks and multi-day plans|
|N07 Baseline|Knowledge hub, onboarding|Existing records|No new acceptance test|Curriculum assignment, assessment and completion evidence|
|N08 Partial|Office support cases|Assignment, category and outcome in work payload|Access, closure and campus tests pass|Investigation history, deadline alerts and end-to-end privacy verification|
|N09 Partial|Department handoff editor|Reuses assigned work and timestamps|Recipient test passes|Task transfer, acknowledgement and weekly aggregation|
|N10 Baseline|Scheduled workflow controls|Existing daily review rules|No new execution test|Builder, approval policies, retries and failure reporting|
|A01 Partial|Office queue, incoming calls and tours|Extra work types|No new check-in test|Kiosk, appointment linking, host notification|
|A02 Baseline|Document center|Existing encrypted files and checklist|OCR integration unverified|Classification, extraction, discrepancy review and provider checks|
|A03 Baseline|Funding, sponsorships and invoices|Existing records|No new funding test|Verify program workflows, reconciliation and deadlines|
|A04 Partial|Research editor and topic list|Work payload stores discovery, optional publication, relevance, action and assignee|Source and date tests pass|Automatic discovery, verification and calendar handoff. Confirm publication dates for legacy combined dates|
|A05 Baseline|Communications, messenger, templates|Existing consent and provider code|External delivery unverified|Unified history and provider connection tests|
|A06 Baseline|Curriculum, checkoffs and practice lab|Existing instructional evidence|No new studio test|Verified exercise sources, presentation, printing and sharing|
|A07 Baseline|Academy One fleet and supply requests|Existing fleet and work records|No new stock test|Inventory ledger, vendors, checkout and purchasing|
|A08 Baseline|Reports, checkoffs and evidence|Existing reporting|No new quality test|Observations, surveys, audit samples, corrective actions and scorecards|
|A09 Baseline|Testing scheduler, ceremony, TPR and career journey|Existing eligibility checks|External services unverified|Integrated verification of retests, eligibility and placement|
|A10 Partial|Finance scenario editor|Validated assumptions in enterprise work|Revenue, break-even and ad ROI unit checks plus browser save and reload pass|Geography, staffing, contracts, equipment and objectives|

## Verification boundaries

- Local client, server, setup and Worker builds, Wrangler dry run and npm test passed. The baseline Cloudflare schema ran twice on empty in-memory SQLite. No new tables or migrations. No production write or recovery operation.
- The existing fictional backup and recovery test passed. Read-only D1 Time Travel bookmark verification succeeded. Refresh before release. Production restore rehearsal and before/after record comparison remain release gates.
- Intermediate expanded Chrome run passed 253 role/module pairs in each of two URL modes, plus student checks. This covers deep links, not exhaustive interaction with every sidebar control. Repeat after final edits.
- No external delivery, research collection, OCR or regulatory submission was attempted. Credential availability is unverified.

- Separate Chrome run clicked 321 top-level and grouped destinations across seven staff roles, including browser history traversal. Campus manager 67, instructor 23, regional admin 68, admin assistant 46, enrollment specialist 29, front desk 15 and owner 73. Use ACADEMY_CLICK_SIDEBAR=1 with the existing browser test. Mobile navigation smoke checks are separate.
- [Draft PR 127](https://github.com/KTWorldSolutions1/KTWS-academy-os/pull/127) passed the [GitHub quality gate on 4b5f382](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51884073345). The separate Cloudflare Workers Builds check also failed on baseline main. Synchronizing the missing QR lockfile entries fixed dependency consistency but the external check still failed. Cloudflare returned HTTP 403 for build logs. Resolve before release.

## Catalyst and continuation release candidate

The matrix above records the first PR checkpoint. The following changes supersede the corresponding baseline entries. No feature is certified solely on the basis of these changes. Signed-in production acceptance remains separate from local synthetic testing.

Admissions & Enrollment retains the enrollment section ID and opens the existing Enrollment 360 workflow. Old recruiting links resolve to its Prospects & follow-ups tab. The front desk retains prospect tools only. Underlying recruiting records keep their original section and revision history. No CRM migration or student duplication is needed.

|Catalyst view|Topic in the enterprise catalyst URL|Evidence, workflows and limits|
|---|---|---|
|Growth dashboard|No topic|Campus counts based on existing leads, linked students and opportunities. Owner and regional comparison of active campuses.|
|Market and labor demand|market|Source and discovery dates, geography, review, assignment and Research Intelligence link. Manual sourcing outside existing discovery coverage.|
|Community outreach|community|Reviewed external opportunities use the existing campus calendar and staff response API. No automatic registration.|
|Funding and grants|funding|Grant leads, provenance, follow-ups and funding authorizations.|
|Strategic partnerships|partnerships|Approved opportunities can create a canonical partner or refer an inquiry with permission.|
|Territories|territory|Compare areas by recorded opportunities and reviews. Filter the opportunity register by territory.|
|Employer and carrier relations|carriers|Employer records, contact dates and existing employment offers.|
|Campaigns|marketing|Campaign-source attribution and marked enrollments, Marketing Studio handoff. No invented ad spend.|
|Forecasts|forecast|Persist prospect count, conversion assumption and net tuition separately from actual receipts.|
|AI opportunities|ai|Explicit public context confirmation and existing AI API. Recommendations remain labeled and require human review. Live generation blocked without OPENAI_API_KEY.|

Each channel uses the existing audited work API with staff, campus and revision checks. The browser test exercises the ten views, mobile width, legacy redirect, saved source review and reload. API tests cover calendar creation, duplicate refusal, role and campus filtering. An opportunity is a follow-up record, never a student, authorization, payment or registration.

### Updated Nexus and Apex scope

|ID|Implementation and checks|Remaining limitations|
|---|---|---|
|N01–N02|Assigned queue and authorized timeline from first checkpoint. New work links to the existing campus and student records.|Full cross-role production history reconciliation pending.|
|N03|Optional local dictation and encrypted time-limited note drafts attached to staff, campus and timer revision. Negative decryption tests.|Browser support varies. Restore and submit online for evidence review. No background auto-credit.|
|N04|CRM consolidation, canonical inquiry referral, missed visit workflow and scenario forecasting.|No external campaign analytics.|
|N05|Independent approvals plus scheduled internal review escalation.|Approval does not execute refunds or adjust hours.|
|N06|Current window simulation retained.|Long-range cohort planning remains partial.|
|N07|Knowledge Hub training, per-revision assessments, acknowledgments and scoped completion history. Two additive tables and one unique completion index. API and browser coverage.|One question per revision. Review expanded course paths separately.|
|N08–N09|Case and shift assignments with workflow review triggers, deadlines and existing reports.|Investigation and weekly summary coverage remains partial.|
|N10|Management configures start dates, trigger types, conditions, reviewer and priority. Existing scheduler creates only internal tasks, with audit and idempotent retries. Local SQLite execution test.|No arbitrary side effects. Errors use Worker logs and automatic retry.|
|A01|Attended check-in, signed-in QR, visit and host task, walk-in inquiry, departure and call log.|No unauthenticated access.|
|A02|Local image recognition where supported, text classification, date and mismatch flags, manual review and encrypted upload.|No universal OCR or PDF extraction. Suggestions do not verify evidence.|
|A03|NCWorks and additional funding categories, campus invoice deadlines and existing authorization checks.|Face values are not receipts or reconciled balances.|
|A04|Existing discovery plus reviewed community event handoff and the Catalyst register.|Automatic research coverage remains limited.|
|A05|Worker secret setup instructions and permission-scoped read-only checks for Resend and Twilio. TPR supports local signing check only.|Live email, SMS and TPR remain integration-blocked. No test messages or submissions.|
|A06|Practice lab includes printable two-support load exercise. Regression checks validate arithmetic and bounds.|Simplified practice only. No certification.|
|A07|Campus stock register, fleet linkage, checkout and returns, ledger, vendors and financial order requests. Browser and API persistence checks.|No vendor dispatch or automatic payments.|
|A08|Evidence-linked evaluations, corrective action assignments and campus scorecards based on closed reviews.|Survey review uses recorded responses. Direct survey collection pending.|
|A09|Booking resource conflict checks, attributed results and remediation. Existing graduation and TPR safeguards retained.|Government connectivity and final submissions not verified.|
|A10|Forecasts, geographic comparison, campaign attribution and existing finance planning.|Staffing and equipment expansion scenarios remain partial.|

### Release gates

GitHub API reported no required checks or active branch rules for main. The established Academy OS production release follows successful main quality checks, independently confirms main SHA, creates a D1 recovery checkpoint and applies the idempotent schema. The separate Workers Builds project targets ktws-academy-os. The established workflow uses ktws-academy-independent. Workers Builds failed on the deployed baseline as well. The log API returned 403 code 12004. Request Workers CI Read for the account. No protection or deployment configuration was disabled.

The deployed Worker secret inventory did not list Resend, Twilio, OpenAI or direct TPR settings. Use Cloudflare Secrets for the configured Worker. No secret values are collected through student or staff forms.

## Production acceptance record for PR 127

[PR 127](https://github.com/KTWorldSolutions1/KTWS-academy-os/pull/127) merged as `b1c389c9bb1e119f0ece80e6dc5268821c3399ce`. The tested branch and merge have the same Git tree. [Main quality](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51895160505) and the [production release](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51895383890) succeeded. The release verified recovery and applied the additive staff training schema. All capabilities above shipped at the stated level of coverage. Full acceptance remains open.

Chrome using fictional records exercised 321 rendered staff destinations, staff and portal access boundaries, the ten Catalyst views at phone width, legacy redirects, review and reload, visitor check-in and departure, inventory and finance persistence, training completion and disconnected provider handling. All 13 public department and topic URLs served the same JS and CSS bytes as the tested application. Unauthenticated API reads were denied. Production role-specific signed-in acceptance was not available.

Production health returned the merge SHA. Domain metadata confirmed ktws-academy-independent with the expected records key present. Before and after release, checksums over selected canonical record IDs, kinds, revisions, timestamps and payload lengths and billing entries matched. Counts also matched for audit rows, file references, reversals, voids, historical settlements and student sessions. These are integrity indicators, not complete comparisons of every file or payload.

### Competing deployment safeguard

The separate Workers Builds check failed on the branch but succeeded on main at 04:13 UTC on December 26. Before GitHub finished its main quality job, the public domain was attached to ktws-academy-os, health returned development and that Worker lacked the records encryption key. The official release restored the intended domain binding and release SHA. The contributing build command is unconfirmed because reading that integration’s logs returned HTTP 403.

The release guard checks the intended domain, Worker and D1 configuration before the established production operations. It rejects a different Wrangler CI Worker name and prevents the separate Workers Builds runner from publishing this production configuration. The manual npm deployment entry point checks before migration. Local Wrangler dry runs succeeded for the intended configuration and rejected the competing target. A Cloudflare administrator should set the extra integration to validation only. The production credentials must remain on the intended Worker.

## TITAN balance reconciliation · December 26, 2026

Read this with the per-feature implementation and storage evidence above and [TITAN](TITAN.md). The following statuses cover the entire requested workflow. All need authenticated live acceptance. A successful release check covers the deployed build, public routes and selected permissions only.

|ID|Current status|Evidence or remaining acceptance|
|---|---|---|
|N01|Partial|Assigned reviews use existing Operations cases. Verify every job function and carry-forward.|
|N02|Partial|Student journey and linked applications exist. Verify historical imports through employment.|
|N03|Partial|Timer and encrypted drafts need offline conflict, signature and mobile device testing.|
|N04|Partial|Visits, assigned follow-up, partner counts, application fields and holds tested locally. Multi-stage sequences remain open.|
|N05|Partial|Deferral requires management. Test end-to-end sensitive decision routing by category.|
|N06|Partial|Capacity filters and rotation alternatives use existing schedules. Long-range commitments need review.|
|N07|Partial|Revision-specific assessments and remediation exist. Test onboarding paths through credential verification.|
|N08|Partial|Scoped support cases exist. Full investigation and deadline escalation acceptance remains open.|
|N09|Partial|Opening and closing confirmations supplement shift handoffs. Verify weekly reporting and unresolved transfers.|
|N10|Partial|Workflow preview, assigned internal tasks, retry history and incidents exist. Verify all allowed action chains.|
|A01|Partial|Front desk steps and visits passed local scenarios. Verify campus-specific kiosk operations.|
|A02|Partial|Classifier and manual review remain limited by file type and device OCR support.|
|A03|Partial|Authorization limits and invoice drafts tested. Charge comparisons require explicit links. Sponsor allocations remain unverified.|
|A04|Partial|Research records and calendar responses exist. Verify recurring coverage for all requested topics.|
|A05|Partial, delivery integration blocked|Consent and internal records are independent. Verify configured Resend and Twilio accounts before delivery tests.|
|A06|Partial|Practice question generation, gradebook and lesson tools need complete curriculum acceptance.|
|A07|Partial|Stock movement and reporting tested. Verify purchase through receipt and financial reconciliation.|
|A08|Partial|Review evidence and scorecards exist. Complete direct survey collection and effectiveness review.|
|A09|Partial, submission integration blocked|Verify readiness through placement. Direct TPR needs authorized connectivity, evidence and explicit submission approval.|
|A10|Partial|Finance scenarios and referral conversion use separate forecast and recorded inputs. Verify expansion modeling.|

## Mobile maintenance checkpoint · 2026-12-27

Production baseline 080c646b8e2fc678f6fec14d2cf3106768ade366, workflow run 52057015018. The shared header now reserves safe areas and 44 px controls. On phones tap Navigation, then the department name or adjacent arrow. All tools opens the authorized categories. The bell opens notifications. See the Live User Guide for recovery steps.

The release gate exercises a fictional Campus Manager with touch emulation and safe-area insets at 320, 375, 390, 414 and 430 px. Real iPhone Safari and Home Screen verification remain a field check. No migration or change to student evidence. Preserve the prior deployment and D1 checkpoint. See the mobile stabilization pull request for deployment evidence and outstanding limitations.
