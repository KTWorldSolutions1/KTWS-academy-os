# TITAN capability matrix and release backlog

Baseline 2026-12-26. Main and live health agreed on 67172930fe5868ca42fbad91a459b78f4041f426. Reconcile this matrix with [Signature](PROJECT_SIGNATURE_FUNCTIONAL_PARITY.md) and the dated continuation sections in [Nexus and Apex](ACADEMY_NEXUS_APEX_PROGRESS.md). The initial unreleased rows there describe an earlier checkpoint.

Missing means no working implementation identified. Placeholder means display only. Partially functional means a material step remains. Operational requires an exercised workflow. Integrated also requires exercised record exchange across modules. Production verified requires observation on the live release for the stated behavior. Local fictional records cannot establish live role acceptance. A classification covers only the behavior named in its row.

## Capability evidence

|Capability and scope|Classification|Evidence and next acceptance boundary|
|---|---|---|
|Release identity|Production verified|GET /api/health matched main. This checks identity only.|
|Signature, Academy One and Mobile|Integrated|Shell, QuickFind, dossier drawer, page pins and phone dock. Browser role checks. Test authenticated production history, touch and install updates.|
|Studio and configurable workspace|Partially functional|Innovation Studio and Signature preferences. Shared saved views, field governance and layout editing outstanding.|
|Saved views across departments|Partially functional|Growth stage and sort, capacity columns and shortage filters use the same allowlisted preference reader. Named presets and account sync remain open.|
|Data, SIS, Enrollment 360, N02|Integrated|Existing profile link, enrollment draft, journey, sessions and ledger. Reconcile imported histories and placement dates.|
|Pulse, N01|Integrated|Day queue and notification tests. Check cross-role completion and escalation delivery.|
|Instruction N03|Partially functional|Timed capture, encrypted draft and instructional outbox. Exercise expiration, disconnection and conflict recovery together.|
|Admissions N04|Integrated|CRM redirect, linked leads, missed visits, referral deduplication. Validate handoff through orientation.|
|Guard and N05|Integrated|Independent decision and denial tests in nexus-apex and audit-hardening. Extend routing without granting payment execution.|
|Enrollment capacity N06|Partially functional|T01 uses capacityWindow for each included day. Still needs individual training requirements and shared staff commitments across campuses.|
|Learn N07 and A06|Partially functional|Staff attempts and revision checks, student study and printable lab. Add prerequisites, bank, instructor grading and remediation.|
|Advocacy N08 and handoff N09|Partially functional|Assigned cases and handoff review. Complete restricted investigation history and weekly carry-forward.|
|Flow N10|Partially functional|Department runner, idempotent task creation and retry tests. Add versioned visual configuration and scoped run failures.|
|Front desk A01|Integrated|Authenticated QR, check-in, host task and departure browser paths. Verify kiosk identity policy at each campus.|
|Document review A02|Partially functional|Supported image recognition and discrepancy flags. PDF extraction and broader device support outstanding.|
|Finance A03|Partially functional|Funding authorizations and invoices, sponsor and reversal tests. Reconcile sponsor receipts against ledger balances.|
|Research A04, Catalyst 2 and 4|Partially functional|Reviewed URLs and discovery dates. Measure recurring source coverage and stale findings.|
|Connect A05|Partially functional|Provider checks, consent controls and disconnected handling. Verify credentials, delivery receipts and reconciliation before live sending.|
|Fleet and resources A07|Integrated|Defect holds, dispatch, checkout and financial requests. Link repair closure to return-to-service evidence.|
|QA A08|Partially functional|Evaluations and corrective action records. Collect respondent input with privacy controls.|
|Testing A09|Partially functional|Scheduling conflicts, results and graduation checks. Verify DMV and TPR evidence separately from practice readiness.|
|Insights A10 and Catalyst 1, 6, 8, 9|Partially functional|Campus comparisons, attribution and forecasts. Scheduled reports, staffing and equipment scenario reconciliation outstanding.|
|Catalyst 3, 5, 7|Integrated|Reviewed event handoff, partner and employer records, consent-aware referrals. Verify calendar responses with production roles.|
|Copilot and Catalyst 10|Partially functional|AcademyRecordSearch uses authorized evidence links. Optional synthesis requires provider verification. Test refusal on unsupported questions.|
|HRIS|Integrated|Onboarding, timeclock, payroll interval and overtime tests. Reconcile staffing projections to skills and approved shifts.|
|Self-service report scheduling with recipient permission recheck|Missing|Existing exports and internal task scheduling do not establish delivery controls.|

## Functional benchmarks

Use [PoliSchool](https://polischool.net/) and [PowerSchool](https://www.powerschool.com/products/student-information/sis/) to trace inquiry, student, attendance and payment continuity. Compare working lists with [Salesforce](https://help.salesforce.com/s/articleView?id=xcloud.basics_list_views_lex_default_lists.htm&language=en_US&type=5) and filtered detail with [Power BI](https://learn.microsoft.com/power-bi/create-reports/desktop-drillthrough). Check progression against [Canvas](https://www.instructure.com/resources/blog/how-use-modules-build-courses-canvas), workforce planning against [Workday](https://www.workday.com/en-us/topics/hr/human-capital-management-software.html), trigger and action controls against [ServiceNow](https://developer.servicenow.com/print_page.do?category=courses&identifier=app_store_learnv2_flowdesigner_zurich_flow_designer&module=course&release=zurich), and defect resolution against [Samsara](https://www.samsara.com/products/telematics/fleet-maintenance). These are comparison criteria, not claims of vendor interoperability.

## Increment sequence

1. T01 extends Enrollment 360 forecasts to 31 days. Check manager-only access, isolation, closed days, weekend selection, daily shortages and export. Read-only with no migration. Revert the application change through the normal release gate if needed.
2. T02 covers reusable saved list preferences. Authorized bulk selection remains open. Verify identity changes, campus switches, disabled storage and narrow screens before sharing across departments.
3. T03 depends on T01. Reconcile verified hours, individual plans, staff commitments, equipment and proposed rotations. Reject conflicts and never post credit from forecasts.
4. T04 depends on T02. Add Studio field definitions, validated relationships and a scoped report builder. Recheck recipient access at scheduled execution.
5. T05 depends on T04. Add Flow version previews, failure history, Pulse escalation and Connect reconciliation. Verify retry idempotency and prevent self-approval.
6. T06 extends Learn, offline conflict handling and QA. Verify revision changes, prerequisites, remediation and duplicate replay.
7. T07 joins T03–T06 for finance, readiness, HR, fleet, research and cited natural-language management reporting. Distinguish estimates, external assertions and verified ledger events.
8. Repeat signed-in desktop and mobile acceptance with authorized production roles for each release. Record release SHA and actual limits in the linked pull request after deployment.

### T01 and T02 joint release evidence

Local automated suite passed with 95 PASS lines. Production build, Worker build and dry run succeeded. Fictional Chrome acceptance exercised legacy routing, student access boundaries, manager reporting at 390px, CSV download and saved opportunity stage and ordering across reload and reset. The expanded table initially overflowed on phones. Inline containment fixed it before release. No database or permission changes. Preferences store enumerated choices in browser storage scoped by account, role, campus, section and topic. Reset removes that view. The live SHA and post-release checks belong in the associated PR because the merge SHA is generated after this file is committed.

## Continuous delivery ledger

The release groups supersede the earlier T01–T08 sequence. The order enumerates 79 release items. This working index includes those, ten engines and eleven cross-cutting checks to track 100 scopes. The last 21 overlap the release work. Initial classifications are conservative triage against the evidence table above, not individual acceptance results. Every applicable row needs the full acceptance checks, including reporting, mobile and production behavior.

Release 1 was verified at 5ee1f7d0fdd38f5bc0ec4ee0ca7848c7cc087d65 in [run 51958644374](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51958644374). Release 2 extends the existing opportunity list and Quick Find. Selection is temporary and read-only. Layout preferences persist locally. No migration. Roll back with a reviewed revert. Remaining work includes broader grid adoption, audited batch changes and authenticated production checks. Next implement Flow preview using the scheduler predicate, then verify inactive reviewers, duplicate revisions and campus filtering.

|ID|Group|Scope|Assessment|Acceptance target|
|---|---|---|---|---|
|1|R2|Advanced grids|Partially functional|Check scoped search, selected rows, reload and phone layout|
|2|R2|Saved columns and views|Partially functional|Check scoped search, selected rows, reload and phone layout|
|3|R2|Context panels|Partially functional|Check scoped search, selected rows, reload and phone layout|
|4|R2|Split workspace|Partially functional|Check scoped search, selected rows, reload and phone layout|
|5|R2|Global search|Partially functional|Check scoped search, selected rows, reload and phone layout|
|6|R2|Bulk review and actions|Partially functional|Check scoped search, selected rows, reload and phone layout|
|7|R2|Activity timelines|Partially functional|Check scoped search, selected rows, reload and phone layout|
|8|R2|Keyboard shortcuts|Partially functional|Check scoped search, selected rows, reload and phone layout|
|9|R2|Role workspaces|Integrated|Check scoped search, selected rows, reload and phone layout|
|10|R2|Responsive visual hierarchy|Partially functional|Check scoped search, selected rows, reload and phone layout|
|11|R3|Visual Flow builder|Partially functional|Preview, route, deny self-approval and retry without duplication|
|12|R3|Triggers conditions and actions|Partially functional|Preview, route, deny self-approval and retry without duplication|
|13|R3|Scheduled automation|Partially functional|Preview, route, deny self-approval and retry without duplication|
|14|R3|Approval routing|Partially functional|Preview, route, deny self-approval and retry without duplication|
|15|R3|Run history and recovery|Partially functional|Preview, route, deny self-approval and retry without duplication|
|16|R3|Custom forms and fields|Partially functional|Preview, route, deny self-approval and retry without duplication|
|17|R3|Dashboard configuration|Partially functional|Preview, route, deny self-approval and retry without duplication|
|18|R3|Internal tasks|Integrated|Preview, route, deny self-approval and retry without duplication|
|19|R3|Document generation|Partially functional|Preview, route, deny self-approval and retry without duplication|
|20|R3|Central notifications|Integrated|Preview, route, deny self-approval and retry without duplication|
|21|R4|Course authoring|Partially functional|Version, assign, grade, remediate and reassess|
|22|R4|Curriculum versions|Partially functional|Version, assign, grade, remediate and reassess|
|23|R4|Interactive lessons|Partially functional|Version, assign, grade, remediate and reassess|
|24|R4|Multimedia|Partially functional|Version, assign, grade, remediate and reassess|
|25|R4|Question banks|Partially functional|Version, assign, grade, remediate and reassess|
|26|R4|Random exams|Partially functional|Version, assign, grade, remediate and reassess|
|27|R4|Assignments and grading|Partially functional|Version, assign, grade, remediate and reassess|
|28|R4|Gradebook|Partially functional|Version, assign, grade, remediate and reassess|
|29|R4|Competency progression|Partially functional|Version, assign, grade, remediate and reassess|
|30|R4|Remediation|Partially functional|Version, assign, grade, remediate and reassess|
|31|R4|Learning analytics|Partially functional|Version, assign, grade, remediate and reassess|
|32|R5|Student 360|Integrated|Check canonical evidence and deny invalid credit|
|33|R5|Individual plans|Partially functional|Check canonical evidence and deny invalid credit|
|34|R5|Rotation recommendations|Partially functional|Check canonical evidence and deny invalid credit|
|35|R5|Instructor and equipment schedules|Integrated|Check canonical evidence and deny invalid credit|
|36|R5|Hour reconciliation|Partially functional|Check canonical evidence and deny invalid credit|
|37|R5|Skills assessment|Partially functional|Check canonical evidence and deny invalid credit|
|38|R5|Mock CDL exams|Partially functional|Check canonical evidence and deny invalid credit|
|39|R5|Eligibility validation|Partially functional|Check canonical evidence and deny invalid credit|
|40|R5|Readiness analytics|Partially functional|Check canonical evidence and deny invalid credit|
|41|R5|Graduation and alumni|Partially functional|Check canonical evidence and deny invalid credit|
|42|R6|Financial ledgers|Integrated|Reconcile actual records and reject unauthorized changes|
|43|R6|Funding reconciliation|Partially functional|Reconcile actual records and reject unauthorized changes|
|44|R6|Accounts receivable|Partially functional|Reconcile actual records and reject unauthorized changes|
|45|R6|Payment plans|Partially functional|Reconcile actual records and reject unauthorized changes|
|46|R6|Budgets|Partially functional|Reconcile actual records and reject unauthorized changes|
|47|R6|Procurement|Integrated|Reconcile actual records and reject unauthorized changes|
|48|R6|Employee management|Partially functional|Reconcile actual records and reject unauthorized changes|
|49|R6|Workforce scheduling|Integrated|Reconcile actual records and reject unauthorized changes|
|50|R6|Fleet maintenance|Partially functional|Reconcile actual records and reject unauthorized changes|
|51|R6|Inventory|Integrated|Reconcile actual records and reject unauthorized changes|
|52|R6|Capacity forecasting|Partially functional|Reconcile actual records and reject unauthorized changes|
|53|R7|Report builder|Partially functional|Reproduce totals from scoped sources and label forecasts|
|54|R7|Scheduled reports|Missing|Reproduce totals from scoped sources and label forecasts|
|55|R7|Drill-down|Partially functional|Reproduce totals from scoped sources and label forecasts|
|56|R7|Campus benchmarks|Partially functional|Reproduce totals from scoped sources and label forecasts|
|57|R7|Anomaly detection|Partially functional|Reproduce totals from scoped sources and label forecasts|
|58|R7|Executive briefs|Partially functional|Reproduce totals from scoped sources and label forecasts|
|59|R7|Growth forecasts|Partially functional|Reproduce totals from scoped sources and label forecasts|
|60|R7|Natural-language reporting|Partially functional|Reproduce totals from scoped sources and label forecasts|
|61|R7|Permission-aware AI|Partially functional|Reproduce totals from scoped sources and label forecasts|
|62|R8|Integration management|Partially functional|Test disconnect, recovery and duplicate delivery|
|63|R8|Connection diagnostics|Partially functional|Test disconnect, recovery and duplicate delivery|
|64|R8|Sync queue|Partially functional|Test disconnect, recovery and duplicate delivery|
|65|R8|Reconciliation|Partially functional|Test disconnect, recovery and duplicate delivery|
|66|R8|Mobile operations|Partially functional|Test disconnect, recovery and duplicate delivery|
|67|R8|Installable app|Partially functional|Test disconnect, recovery and duplicate delivery|
|68|R8|Offline recovery|Partially functional|Test disconnect, recovery and duplicate delivery|
|69|R8|Reliable sync|Partially functional|Test disconnect, recovery and duplicate delivery|
|70|R8|Notification preferences|Partially functional|Test disconnect, recovery and duplicate delivery|
|71|R9|Capability verification|Partially functional|Collect production evidence by role and campus|
|72|R9|Departmental journeys|Partially functional|Collect production evidence by role and campus|
|73|R9|Role acceptance|Partially functional|Collect production evidence by role and campus|
|74|R9|Campus isolation|Partially functional|Collect production evidence by role and campus|
|75|R9|Security and privacy|Partially functional|Collect production evidence by role and campus|
|76|R9|Accessibility and responsive layouts|Partially functional|Collect production evidence by role and campus|
|77|R9|Production performance|Partially functional|Collect production evidence by role and campus|
|78|R9|Data integrity|Partially functional|Collect production evidence by role and campus|
|79|R9|Deployment certification|Partially functional|Collect production evidence by role and campus|
|80|Engine|Flow|Partially functional|Exercise across two departments with denied access tests|
|81|Engine|Studio|Partially functional|Exercise across two departments with denied access tests|
|82|Engine|Data|Integrated|Exercise across two departments with denied access tests|
|83|Engine|Insights|Partially functional|Exercise across two departments with denied access tests|
|84|Engine|Learn|Partially functional|Exercise across two departments with denied access tests|
|85|Engine|Connect|Partially functional|Exercise across two departments with denied access tests|
|86|Engine|Copilot|Partially functional|Exercise across two departments with denied access tests|
|87|Engine|Guard|Integrated|Exercise across two departments with denied access tests|
|88|Engine|Pulse|Integrated|Exercise across two departments with denied access tests|
|89|Engine|Mobile|Partially functional|Exercise across two departments with denied access tests|
|90|Acceptance|Record creation|Partially functional|Repeat for each applicable workflow using fictional records|
|91|Acceptance|Record editing|Partially functional|Repeat for each applicable workflow using fictional records|
|92|Acceptance|Relationships|Partially functional|Repeat for each applicable workflow using fictional records|
|93|Acceptance|Filter and search|Partially functional|Repeat for each applicable workflow using fictional records|
|94|Acceptance|Validation|Partially functional|Repeat for each applicable workflow using fictional records|
|95|Acceptance|Permissions|Partially functional|Repeat for each applicable workflow using fictional records|
|96|Acceptance|Persistence|Partially functional|Repeat for each applicable workflow using fictional records|
|97|Acceptance|Audit history|Partially functional|Repeat for each applicable workflow using fictional records|
|98|Acceptance|Error handling|Partially functional|Repeat for each applicable workflow using fictional records|
|99|Acceptance|Cross-department links|Partially functional|Repeat for each applicable workflow using fictional records|
|100|Acceptance|Production verification|Partially functional|Repeat for each applicable workflow using fictional records|

R2 local evidence includes 96 PASS lines, production builds, Worker dry run and fictional Chrome scenarios for keyboard navigation, scoped activity, selection, compact column reload and narrow screens. Release checks and exact merge SHA are tracked in the associated PR.

### R3 increment

Preview campus workflow matches and validate active management reviewers. R2 merged via #130 at e1131ffa9463c015b5fdc2a46f2d23dfa05264a7. R3 passed 97 automated PASS lines, builds, dry run and fictional browser preview after one student drawer timeout on the first run. Run failure recovery and configurable actions remain partial. Next extend learning response history. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### R4–5 increment

Add revision gradebook and shared individual training plan breakdown. R2 and R3 live SHAs matched after runs 51960135994 and 51960589539. Both passed 14 entry checks, six asset comparisons, five access denials and eight selected D1 comparisons. R4 and R5 passed 99 automated PASS lines, builds, dry run and fictional Chrome including a missed answer, successful retry and category breakdown on both deep links. Respondent counts exclude nonrespondents. Training forecasts do not award hours. Next extend inventory reporting, provider diagnostics and certification checks. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Release verification procedure

Build the reviewed SHA with npm run build:cloudflare, retain its dist directory and run `node scripts/verify-titan-release.mjs MERGE_SHA DIST_DIRECTORY` after the established production release. This checks release identity before and after, 17 public URLs, entry and lazy Signature assets, and five anonymous denials. Timings include network and HTTP response only. This check cannot attest to role behavior, a complete restore, or authenticated performance.

|Increment|Evidence|Outstanding|
|---|---|---|
|R2 #130|[Live e1131ff](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51960135994) and scoped date/selection tests|Batch mutation policies and reuse outside growth|
|R3 #131|[Live 70b0164](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51960589539) and scheduler preview tests|Durable failure history, operator retries, form designer|
|R4–5 #132|Merged 997a5d5. Local checks cover staff response retries and student category forecasts|Full student gradebook, course paths and conflict-aware rotation suggestions|
|R6–9|Inventory exception and order filters, category/vendor drill-down, CSV, offline connection checks and public acceptance script|Scheduling, persistent provider history, background replay, live role and accessibility certification|

Resend, Twilio, direct TPR and optional AI require authorized provider settings. Check each provider independently without live delivery or filing. Workers Builds logs need Workers CI Read. Confirm diagnostics before changing that integration. Production role tests require approved signed-in test sessions. No test is allowed to invent evidence.

### R6–9 increment

Extend campus inventory reporting, offline diagnostics and public release verification. 100 automated PASS lines, builds, Worker dry run and stable fictional browser run passed. An earlier browser run overlapped asset regeneration and logged a 503. Stable rerun clean. Next implement durable Flow execution failures with scoped reviewer recovery, then verify idempotent retries and denied access. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Flow reviewer recovery checkpoint

R4–5 deployed [997a5d5](https://github.com/KTWorldSolutions1/KTWS-academy-os/actions/runs/51961339712). The verifier passed 17 public entry checks, six matching assets and five anonymous denials. Eight selected D1 indicators were unchanged. R6–9 merged at a2770d7 via #133. Its live evidence is tracked separately.

This follow-up creates flow_incidents and two indexes additively. It groups scheduled checks that cannot assign an active management reviewer, records closure on reviewer validation or disabling the rule, and lists up to 100 incidents for the authorized campus. Reviewer validation alone does not confirm task creation. Storage failures and other exceptions still use Worker logs. Full local schema replay twice and SQLite integrity checks passed. No source details or employee identity are copied into the incident log. Roll back code via reviewed revert and retain the additive table for historical evidence.

Local evidence includes 101 automated PASS lines, builds, Worker dry run, Chrome manager access, cross-campus and instructor denials, fictional retries and a single task per source revision. Next verify the released table and indexes via sqlite_master, denied anonymous API access and matching public assets. Then expand Academy Studio with versioned internal field definitions, validation on both client and server, and non-destructive editing. Retest manager-only editing, campus isolation, form versions and historical values. Use the 100-row index above for remaining coverage.

### RStudio increment

Publish and preserve versioned campus process forms. R6–9 released a2770d7 via 51961742937 with 17 entry checks, six matching assets, five anonymous denials and unchanged selected D1 indicators. Flow recovery merged as e38a125 via #134. Studio adds management-only field definitions to the process review editor. Existing audited records hold responses and server-sourced field snapshots. 102 automated PASS lines, builds, dry run and fictional publish, required-field and reload browser tests passed. Next extend reviewed practice diagnostics with randomized selection and missed-objective targeting. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RLearn increment

Build randomized practice drafts from reviewed objectives. Flow recovery live e38a125 via 51962178753. D1 table and indexes confirmed, anonymous incident requests denied and integrity indicators unchanged. Territory entry asset mismatch cleared on repeat and full verifier passed. Studio merged at 0d457bb. Learning checks passed 103 automated PASS lines, both builds, Worker dry run and fictional Chrome confirming draft persistence. Randomization does not grant grades or publish tests. Next extend Rotation Board with conflict-aware alternatives for draft assignments. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

## Enterprise balance directive

Planning targets for upcoming delivery are approximately 55% administration, admissions, funding and growth, 25% learning and instruction, and 20% executive oversight, compliance and verification. These are effort targets. No feature count or delivery percentage implies acceptance.

The underlying role catalog currently distinguishes Owner, Regional admin, Campus manager, Admin assistant, Enrollment specialist, Front desk and Instructor. Recruiter, finance, student services and fleet duties need scoped task views and explicit grants before treating them as independent login roles. Do not infer access from job titles.

|Workstream|Existing integration|Remaining operational acceptance|
|---|---|---|
|Personal workspaces|Signature Day, assignments, calendar and alerts|Campus managers and executives need approval and exception drilldowns. Admin assistants need filing and correspondence. Enrollment specialists and recruiters need assigned pipelines. Finance needs sponsor deadlines. Instructors need eligible rosters. Student services needs confidential interventions. Fleet needs repair queues. Test daily tasks, appointments, alert handling, metrics, quick actions and record access for each.|
|Admissions and Appointment Center|Enrollment 360, lead links, appointment conflicts and missed visits|Officer queue, configurable application fields, follow-up sequences, collection, verification, review and approval, funding eligibility, deferral and scheduling, prospect communication history, productivity and conversion denominators|
|Administrative Workbench and Operations Desk|Front desk, scoped support requests, forms, approvals and calendar|Opening and closing checklists, case histories, filing, correspondence, signature requests, recurring tasks and appointment coordination|
|Finance and Funding Center|Student ledger, sponsor evidence, invoices, purchase requests|Agency relationships, WIOA and other authorization matching, sponsor billing, payment plans, balance follow-up, refund calculations and independent approvals, ledger reconciliation, campus reporting|
|Growth and Relationship Center|Catalyst register, event intake, referrals and partner links|Outreach campaigns and events, prospective organization research, territory ownership, employer sponsorships, attribution, templates, partner scorecards and demand forecasting|
|Shared tools|Studio forms, report filters, communication consent, campus intelligence|Document Studio generation, Forms Studio reuse, Report Studio schedules, Communications Center authorization and Business Intelligence drilldowns. All ten tools reuse scoped data, named settings, record panels, approvals, audit and controlled bulk actions.|
|Administrative automation|Flow internal review tasks, Guard permissions and Pulse notifications|Trace referral to application, application to enrollment, funding to billing, enrollment to assignment, attendance exception to intervention, graduation to reconciliation and placement, complaint to investigation and resolution, onboarding to credential review, purchase request to approval and reconciliation. Check duplicate events, stale data and independent human decisions at every handoff.|

Every row above is partially functional. Apply acceptance rows 90–100 plus mobile, reporting, automation, accessibility and production checks. Provider access does not block internal queues. No third-party sends, money movement, signatures, training credits or filings originate from a forecast or reminder.

### ROperations increment

Extend scheduled inventory reporting and suggest draft rotation alternatives. Studio and Learn deployed via 51962565301 and 51962940886. Both passed 17 entry checks, six asset comparisons, five denied reads and unchanged selected integrity checks. Operations passed 104 automated PASS lines, builds, dry run and fictional browser tests including inventory history, CSV and campus change. Seven sampled axe views returned zero violations. Next link verified sponsor authorizations to the existing funding invoice editor and enforce campus and authorized amount checks. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RFunding increment

Link campus sponsorships to invoice drafts and enforce authorization limits. Operations merged via #137 at 64cf9b4. Funding uses recorded sponsorships, evidence, agency and invoice references. Existing manual invoices remain available. Over-limit, stale, invalid and wrong-reference tests passed, along with 105 automated PASS lines, builds, dry run and fictional browser draft creation, filtering, edit and reload. No payment, external invoice or filing. Next integrate admissions visit scheduling and partner conversion drilldown. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RAdmissions increment

Connect Enrollment 360 follow-up, referral scorecards and Front Office daily checks. Funding 7886d0b deployed through 51964663941 with 17 public URLs, six matched assets, five access denials and eight unchanged D1 checks. This increment passed both builds, dry run, npm test and fictional Chrome scenarios including checklist persistence, admissions visits and partner links. These areas remain partial. Next connect overdue applications to assigned internal follow-up tasks with deduplication, campus and role denial tests, then verify live role behavior with authorized accounts. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RReview increment

Assign due inquiries through existing Operations cases. Admissions merged at 3bc3d07 via #139. Existing cases and lead-linked tasks suppress duplicate assignments. Local npm test, production builds, dry run and the fictional browser suite passed including assignment, reload and duplicate suppression. Next add configurable application fields using versioned Studio definitions with campus and role tests, then test the complete referral through enrollment path. Production acceptance remains open across all balance areas. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RApplications increment

Publish versioned campus application fields from Academy Studio. Admissions 3bc3d07 deployed via 51965824506. Initial forecast entry mismatch cleared on two full retries. Eight D1 checks unchanged. Review merged at 9c92ab5. Applications keep the server-selected fields from creation. Existing profiles and past submissions are unchanged. Local tests, both builds, dry run and fictional Chrome application creation, save and reload passed. Next test deferral and rescheduling with explicit approval, linked calendar history and no reserved seat before approval. Live staff acceptance remains open. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Enterprise balance acceptance checkpoint

|Area|Verified with fictional records or local regression tests|Still open|
|---|---|---|
|Funding|Linked sponsorship validation, draft invoice, filter, edit and reload (#138)|Receipt reconciliation, sponsor disputes, refunds and complete receivables aging|
|Enrollment and Growth|Personal queue, scheduled visit, linked inquiry, partner counts (#139), due assignment and duplicate suppression (#140)|Recurring sequences, attribution exceptions, recruiter territories and end-to-end productivity reporting|
|Front Office|Individual server-attributed steps, date boundaries and opening reload (#139)|Escalation for incomplete rounds, correspondence, filing and signatures|
|Studio and Enrollment|Campus fields, server snapshot, approval checks (#141), waitlist and hold history|Due-review calendar links, seat reassessment, notification and access review|

Treat these as partially functional until authenticated production acceptance. Assignment release 9c92ab53e566566d4ba654e7f3e04193d0a14b59 passed production run 51966300877, 17 public entries, six assets, five protected endpoint denials and eight unchanged D1 indicators. No production case or applicant was created by the tests.

### RHolds increment

Preserve waitlists and record management deferrals in Enrollment 360. Application fields merged at 56efeee. Server checks prevent enrollment while deferred. Resume requires a separate decision and leaves the proposed cohort empty. Local npm test, builds, dry run and synthetic Chrome deferral, reload and release passed. Next connect due review dates to the admissions queue and calendar without generating appointments or changing original visits. Retest duplicate, mobile and role paths before promotion. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RCalendar increment

Link management deferral dates to the campus calendar and application queue. Application fields deployed at 56efeee via 51966764799. Initial inconsistent reads cleared on three complete repeats. Holds merged at 8204aea. Calendar entries are derived from active holds and omit reasons. Isolated local builds, npm test, dry run and Chrome on port 4188 passed including queue to calendar to linked application and resumption. Next reconcile outstanding sponsor billing to existing ledger entries without automatic payment posting, test permissions and compare balances. Outstanding live role checks and balance backlog above still apply. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Balance checkpoint · funding reconciliation

The deferral increment 8204aeadc7dc5582118139dd9aa9671ec5ed0839 passed production run 51967321799, three public verification passes and the eight D1 comparisons. Local fictional Chrome sweep on the corresponding build passed 321 sidebar clicks and 506 classic and Signature deep-link loads for owner, regional admin, campus manager, administrative assistant, enrollment specialist, instructor and front desk. Seven axe samples reported zero violations. This does not certify every page or a live role session.

Calendar merged at 1e4d4e838c240fd571770f88042b8cc8e8d594e1. See the [calendar PR](https://github.com/KTWorldSolutions1/KTWS-academy-os/pull/143) for post-release evidence. Calendar and Enrollment 360 now derive pending manager reviews from the same saved decision. Existing appointments remain independent.

The next finance increment lets management connect a draft to an open campus charge. Linked invoice face amounts including drafts cannot exceed the original charge. Never infer sponsor payment from charge receipts, old settlements, or a zero balance. Existing invoices receive no inferred link. Issued invoices remain immutable. Management must review sponsor remittance and allocation separately. No billing row is created by linking a charge.

Remaining acceptance includes restricted live sessions for staff and student, separate sponsor remittance attribution and disputes, balance follow-up routing, internal correspondence tracking, and release 2–9 gaps above. Preserve the 55/25/20 effort targets. External dependencies remain separate from internal review work.

### RLedger increment

Compare sponsor invoices with manager-selected campus tuition charges. Local npm test produced 113 PASS lines. Both builds and dry run passed. Isolated Chrome passed 17 scenarios including management comparison, link persistence, exact cents and restricted enrollment staff access. Next add independently reviewed allocation exceptions for confirmed sponsor receipts and reversal tests, verify mobile and cross-campus denials, then rerun deployment checks. See balance checkpoint for outstanding acceptance. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RStability increment

Require consecutive production SHA and asset matches after Cloudflare deployment. Calendar 1e4d4e8 passed production run 51967794400 after an initial mismatch. Ledger comparison merged at 4ba1daa. Repeated transient public version mismatches motivated an additional read-only gate following all existing smoke tests. Local npm test reported 114 PASS lines, both builds and dry run passed, and live read-only rehearsal matched twice. Retry only stale HTML and valid prior SHAs. The same application build passed standard Chrome tests. The next task is to review unresolved funding exceptions against confirmed credits and reversals, test staff restrictions and mobile review, and verify the live release through this gate. The Nexus and Apex status table and balance checkpoint track remaining work. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RSponsor increment

Review sponsor allocations and receipt disputes in Funding Invoices. Resumed at 2d31ec6. Manager proposals reserve confirmed credit without posting money. Independent decisions, internal disputes, releases and reversal exclusions use audited work records. The ledger remains authoritative. Local builds, dry run, 115 PASS lines and fictional Chrome including phone submission and queue reload passed. Two-account billing regression covered denial, independent approval, reversal, dispute and release. External dispute filing and live staff acceptance remain open. Next implement assigned correspondence and verified student filing. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RMail increment

Route assigned correspondence and document reviews through Front Office. Sponsor review merged at 5285c74 via #146. Correspondence links students, partners and inquiries. Closure requires management and file requests require a verified campus original. No automatic signature or delivery. Local tests, production builds, dry run and full fictional browser run passed, including saved filtering, bulk reassignment and timeline reload. Next register these workflows in the existing Academy One service and verify server authorization, recovery and persistence. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Academy One execution checkpoint

See [the coverage inventory](ACADEMY_ONE_COVERAGE.md). The staff command path is part of the existing Academy One API. It uses the signed-in account, active campus and current role, then delegates writes to the existing records service. The isolated student path has no command authority. A command creates no regulatory submission, signature, enrollment approval or external communication.

- Registered deterministic workflows include creating or resuming Enrollment 360 drafts, assigned inquiry follow-ups, internal document requests, due-work counts and scoped navigation. The Flow handoff initially opens the manager workspace. Program selection, signatures, funding and approval remain in Enrollment 360.
- The private history table and index are additive. Keep them on application rollback. Do not restore D1 over subsequent production activity. Verify the pre-release recovery artifact first.
- Still open are broader action registration, proactive exceptions, automation configuration, context from approved documents, multi-action dependency planning, immutable execution transition history and live authenticated role acceptance. The existing OpenAI drafting service is isolated from command execution. No generative execution provider has been verified.
- Preserve the administrative and financial checkpoints above. Next exercise independent denial and retry cases, then add Flow draft creation with editable preview and manager-only activation.

### ROne increment

Run scoped Academy One commands through Enrollment 360 and the records service. Sponsor reviews and correspondence deployed via 51998450309 and 52000468887. Each matched two release checks and eight unchanged D1 indicators. Local builds, dry run, 117 PASS lines, isolated double migration and restore, full synthetic Chrome and linked record readback passed. Next expand Flow preview and business exceptions. No generative provider or external send. Additive command history and index. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### ROneFlow increment

Preview Flow drafts and surface authorized operational exceptions in Academy One. Command service merged in #148 at 900c819. Existing Flow predicates preview current matching work, including correspondence and sponsor reviews. Saving creates an inactive rule only. The manager must enable through Academy Flow. Local builds, dry run, 118 PASS lines and Chrome verified manager draft readback and no generated task before activation. Recommendations link to authorized campus queues. Next integrate configurable internal recruitment sequences and visit scheduling. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RSequence increment

Schedule campus visits and configurable recruitment review sequences in Academy One. Command release 900c819 deployed via 52001322197 with two verification passes, D1 table and index present and eight unchanged indicators. Flow merged at 62ce830 via #149. New internal two to five step review tasks and conflict checked visits use existing records. No external sends. Both local builds, tests, dry run and fictional Chrome passed including mobile record readback, replay and cancellation. Next add scoped business reports, approval requests and file attachment review. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RBusiness increment

Route student approval requests and report campus performance in Academy One. Flow 62ce830 verified via 52001883109 with two passes and eight stable database indicators. Sequence #150 merged at 7302a2d. Manager-only campus report separates receipts from historical credit and invoices. Registrar requests leave the underlying student and ledger unchanged. Both builds, 119 automated checks, dry run and local fictional browser suite passed including approval readback and report access denial. Next verify production, then implement authorized file references, cross-role queue acceptance and concurrent duplicate review safeguards. Live authenticated role tests and provider tool calling remain open. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

## P0 · Training Accountability & Verification Center · pilot increment

Base release 7805ba2. Staff use Academy One → Digital log. Students use My Training → Training log. Greensboro is the initial campus by name, with explicit owner overrides. No additional sidebar or replacement of the existing student timer. Use confirmed calendar assignments, active instructors and checked vehicles. The clock records evidence separately from the guarded attendance, billing, completion and TPR processes. No historical hours were imported.

|Area|Evidence and next acceptance|
|---|---|
|Live capture and blocks|Server clock, guarded start, pause, resume, activity switch, assessment and separate signature. Unique student, driving vehicle and supervising driver constraints plus bidirectional Yard Rotation guards. Assigned instructor only. Next test inter-instructor handoff and block reassignment with concurrent managers.|
|Statements and reviews|Visible after signing. Acknowledgment does not block a later dispute. Private case notes, escalation, corrective action and student-visible response. Exclude erroneous unverified clocks with reason. Still need signed-record amendments, instructor response, evidence attachments and independent investigation routing.|
|Analysis and commands|Scoped day, student and cumulative minutes. Academy One queries for weekly verified driving by full name, missing verifications and disputed records. Friday manager report includes signed minutes, pending signatures and student, instructor and vehicle breakdowns for review before insertion into draft. Expand peer adjustment, utilization denominators and additional confirmed commands.|
|Supplemental and readiness|Supplemental activity requires confirmed supplemental assignment and instructor site attestation. Separate permission evidence, availability, testing accommodations and readiness reconciliation remain open. No new eligibility criteria.|
|Reporting and integrations|Manager instructional CSV manifest logged before download. Delivery and vendor acceptance unverified. No administrative migration. Add discrepancy queue, printable reports and evidence packets.|
|Release safety|Additive training_watch, training_reviews, training_pilot and scoped indexes in SQLite and D1. Schema replay tested. Revert application through reviewed PR while retaining evidence tables. Never delete populated tables to roll back. Check the implementation PR for deployment evidence. Live authenticated acceptance still required.|

Fictional acceptance includes signature, pause/resume, separation of driving minutes, overlap constraints, role and campus denial, confidential dispute after acknowledgment and no change to training credit. Production checks are read-only. Do not infer actual hours from missing statements, use elapsed time to certify training, or infer misconduct from differences in opportunity.

## P0 priority change · historical review and usability

Training accountability pilot PR #152 merged at 5ff3078, production run 52006731638 succeeded. Three tables and four cross-screen conflict triggers verified. The extended fictional sweep covered 321 sidebar clicks and 506 deep links before the historical fix. A later production build reported development. Preserve separate branch accountability-review at 9446b64 for future verification. Discretionary expansion paused.

Initial discoverability audit found 53 campus manager destinations, 59 owner, 35 administrative assistant, 20 enrollment, 20 instructor, 54 regional and 12 front desk. Route counts do not establish usability. Historical results were separated across Grades, Student 360, the graduation review and the portal. The correction links source review to the existing record, explains missing evidence and avoids changing navigation. Other findings include technical assistant modes in command labels, long undifferentiated tool lists, and no common task-level onboarding. Remaining acceptance requires observed five-role workflows and a separate scoped usability increment. Keep the existing sidebar intact for the P0 correction.

### RGuidance increment

Guide managers directly to graduation evidence from Academy One. PR #153 verified in production via 52051376595. Searchable task help and a campus-scoped graduation shortcut use the existing student record. No sidebar changes. Both builds, 121 local checks, dry run and fictional Chrome passed including the direct evidence form and historical portal readback. Human usability sign-off and live authenticated acceptance remain open. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RStable increment

Stabilize daily operations and synchronize the role-aware Live User Guide. Baseline 106073f. Includes supervised training corrections, home routing, document request deduplication, balance alerts and contextual help. Local suite, builds, dry run and registry validation passed for 73 staff destinations, 10 staff paths, student help and 16 command definitions. Full browser rerun pending after correcting duplicate fixture. See docs/OPERATIONS-HANDOFF.md for release and maintenance steps. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RMobile increment

Restore safe-area mobile navigation and fit student portal controls. Recovered production 080c646. Reproduced the 32 by 42 menu and 441 px student header. Chrome and WebKit touch checks passed for five widths. The fictional portal upload now fits at each width. Automated suite, builds and dry run passed. Physical iPhone and authenticated production acceptance remain open. Live Guide includes updated mobile procedures. See docs/OPERATIONS-HANDOFF.md. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### RUsability increment

Put attendance and daily records before secondary tools. Maintenance against 1af6be7. Existing attendance validation and persistence retained. Added confirmation for revisions, visible roster safeguards, five phone sizes and desktop checks, real fictional record readback, enrollment entry and Academy One help checks. Local suite 122 pass lines, production builds and dry run passed. See docs/task-first for the 73-screen inventory and before and after images. Full browser and Actions gates required before release. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.

### Attendance workflow

Add evidence-based attendance entry and weekly record review. 123 local checks, production builds, Wrangler dry run, extended Chrome suite and focused Chrome and WebKit workflows passed using fictional records. Includes 320–1440 px, corrections, duplicate prevention, weekly history, print layout and Chrome CSV. PoliSchool sign-in, physical iPhone, installed PWA and authenticated production testing remain unverified. See docs/ATTENDANCE-MAPPING.md. No schema change. Use a reviewed revert for rollback. See the associated PR for post-merge checks.
