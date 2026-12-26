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
