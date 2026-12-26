# Academy Nexus and Apex implementation log

Production baseline [4a31d0c](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51879393958) matched the health endpoint and main. Worktree branch `academy-nexus-apex` preserves the previous checkout and its local acceptance notes. No new sidebar destination or shell. All rows remain unreleased. “Baseline” means the named existing code is available for reuse and has not passed acceptance for the expanded scope.

|ID and status|Reuse and frontend|Database and backend|Integration and tests|Outstanding work|
|---|---|---|---|---|
|N01 Partial|Signature Day queue|Read existing records|Tasks, appointments and department work. Unit pass|Verify all role landing pages and synchronize review outcomes|
|N02 Partial|Dossier Journey timeline|Read authorized linked records|Session and document scope tests pass|Ledger, messages, test and placement event history|
|N03 Baseline|Academy One timer, instructional outbox, safety desk|Existing review storage|No new capture test|Dictation, offline protection, replay and duplicate-credit review|
|N04 Partial|Recruiting follow-up and no-show queue|Read appointments and leads|Recovery ordering and isolation tests pass|Screening, attribution and pipeline forecast|
|N05 Partial|Registrar approval requests|Existing audited work payload with reason and category|Manager transition tests pass|Configurable routing, escalation and independent reviewer API tests|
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
|A10 Partial|Finance scenario editor|Validated assumptions in enterprise work|Revenue, break-even and ad ROI unit checks pass|Geography, staffing, contracts, equipment and objectives|

## Verification boundaries

- Local client, server, setup and Worker builds, Wrangler dry run and npm test passed. The baseline Cloudflare schema ran twice on empty in-memory SQLite. No new tables or migrations. No production write or recovery operation.
- The existing fictional backup and recovery test passed. Production D1 backup, recovery and pre/post record comparison remain release gates.
- Intermediate expanded Chrome run passed 253 role/module pairs in each of two URL modes, plus student checks. This covers deep links, not exhaustive interaction with every sidebar control. Repeat after final edits.
- No external delivery, research collection, OCR or regulatory submission was attempted. Credential availability is unverified.
