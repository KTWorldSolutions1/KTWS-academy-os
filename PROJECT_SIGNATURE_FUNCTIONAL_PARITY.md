# Academy OS functional parity review

Compared deployed 113401a to 230cf03 and the recovery branch. GitHub production run history establishes deployment order. It cannot prove that every legacy workflow worked. No baseline file was deleted. The review distinguishes accessible navigation, code continuity, automated behavior and live acceptance.

| Area | Regression or change | Recovery and verification |
|---|---|---|
| Dashboard, intelligence and reports | Role dashboards replaced Today as the landing view. Section links were hidden. | All tools first in navigation, favorite shortcuts on dashboard, recent students within session. Original overview, intelligence and reports retained. |
| Admissions and student services | Dossier and active counts are narrower than the complete student record. | Retain Student 360, original enrollment, records, review and exports. Restore visible campus choices including unassigned in tools. |
| Classroom | Current roster omits advanced or inactive students. This behavior predates Signature. Campus filter was hidden. | Add direct attendance shortcut and all-status history to the shared training center. Synthetic mobile read-back in both workspaces. Preserve individual, bulk and correction paths. |
| Yard, road, scheduling | Board and instructor start page displaced shortcuts. Publication guards and lesson review added. | Restore itinerary and section chooser, retain original dispatch, observed time, skills, closeout, rotation and evidence protections. Monday synthetic exercise covers handoff. |
| Graduation, TPR, testing | Returners excluded from active counts. Ceremony separate from instructional status. | History includes returners. Graduation and historical theory tests retained. No evidence synthesized or federal submissions sent. |
| Staff and administration | Top bar, time clock, demo controls, website preview, onboarding and role preview obscured. | Restored tool header, quick clock, section and mode controls, owner preview and authorized onboarding links. |
| Student, sponsor and agency access | Sign-in and portal loading changed to lazy imports. Existing dedicated entry points remain. | No change to server access boundaries. Student portal and secure uploads are disabled in production configuration. No live end-user acceptance claimed. |
| Finance, HR, communications, fleet, safety, integrations | No deleted handlers. Local payroll schema and safety ordering changed. Visibility affected by hidden section controls. | Original modules and report paths retained. Existing automated coverage includes billing, reversals, payroll, compliance and communications. Stripe settlement, carrier delivery, DMV, TPR and vendor operations unverified live. |
| Permissions and API | No production schema or Worker router diff. Records endpoint adds employee ID, rotation and review data. New guards restrict unsafe transfers, reactivation and publication. | Keep safety checks. Navigation and role policy sources match the baseline. Separate tests check campus access, correction history and lifecycle. |
| Workspace choice | Original session flag was browser-wide. No reciprocal in-app switch. | Live authenticated staff use Signature only. Legacy workspace preferences are ignored, old URL selectors resolve into Signature without losing view or record parameters, and no workspace switch is offered. All role-authorized operational modules, favorites and records APIs remain shared. Sample-mode/public walkthroughs remain isolated from production records. |
| Automated tests | Previously optional browser review. | Added baseline inventory and browser gate. Tests exercise role menus, search, scope, saved history and legacy-link normalization into the single Signature workspace. Route literal checks detect removal and do not establish service availability. |

## Page inventory

Each row names the unchanged operational page and authorized staff roles. O = Owner, R = Regional admin, M = Campus manager, E = Enrollment specialist, A = Admin assistant, F = Front desk, I = Instructor. Browser checks compare both navigation surfaces to this policy. A listed page does not establish that its external integrations or every write path have passed live acceptance.

| Section | Page | Module | Roles |
|---|---|---|---|
| Dashboard & Reports | Today | overview | O R C E A F I |
| Dashboard & Reports | Innovation Studio & Safe Playground | innovation-studio | O R C |
| Dashboard & Reports | Active Alerts & Resolutions | attention | O R C E A F I |
| Dashboard & Reports | Announcements & Closures | school-notices | O R C A |
| Dashboard & Reports | Student Help | operations | O |
| Dashboard & Reports | Friday Staff Reports | weekly-staff-reports | O R C E I |
| Dashboard & Reports | Weekly Report | manager-brief | O R C |
| Dashboard & Reports | School Numbers | insights | O R C |
| Dashboard & Reports | Campus Intelligence | intelligence | O R C |
| Student Records | Student List | students | O R C E A F I |
| Student Records | Bulk Agreement Upload & Student Files | document-center | O R C A |
| Student Records | Student Photos & Badges | student-id-studio | O R C A |
| Student Records | Email & Text Students | student-communications | O R C E A |
| Student Records | Student Portal Logins | student-access | O R C |
| Student Records | Student Portal Demo | student-portal-preview | O |
| Admissions & Calendar | New Inquiries | leads | O R C E A F |
| Admissions & Calendar | School Calendar | calendar | O R C E A F |
| Admissions & Calendar | Event Signups | event-intake | O R C E A F |
| Admissions & Calendar | Roster Import & DMV Forms | rosters | O R C A |
| Classes & Training | Daily Training Review | closeout | O R C A I |
| Classes & Training | Inter-school transfers | school-transfers | O R C |
| Classes & Training | Daily Training Plan | dispatch | O R C A I |
| Classes & Training | Take Attendance | courses | O R C A I |
| Classes & Training | Testing Scheduler | testing-scheduler | O R C I |
| Classes & Training | Yard Rotation Board | yard-rotation | O R C I |
| Classes & Training | Maneuver Grading | maneuver-grading | O R C I |
| Classes & Training | Lesson Checkoffs | lesson-checkoffs | O R C A I |
| Classes & Training | Instructor Schedule & Lesson Plans | driver-playbook | O R C A I |
| Classes & Training | Knowledge Checks & Retakes | learning-diagnostics | O R C A I |
| Classes & Training | Classes & Dates | classes | O R C E A F I |
| Classes & Training | Trucks & Equipment | fleet | O R C A |
| Classes & Training | FMCSA / ELDT Reporting | tpr | O R C A |
| Staff & Scheduling | Staff Messenger | staff-messenger | O R C E A F I |
| Staff & Scheduling | Tasks & Appointments | tasks | O R C E A F I |
| Staff & Scheduling | Safety Concerns | safety | O R C A F I |
| Staff & Scheduling | Employees | staff | O R C A |
| Staff & Scheduling | Staff Licenses | credentials | O R C A |
| Staff & Scheduling | Work Schedules | shifts | O R C A |
| Staff & Scheduling | Time Clock & Payroll | timeclock | O R C E A F I |
| Staff & Scheduling | Campus Payroll Spreadsheet | payroll-report | O R C |
| Funding & Employers | Outreach | growth | O R C E |
| Funding & Employers | Partner List | partners | O R C E A |
| Funding & Employers | Job Offer Letters | employment-offers | O R C E |
| Funding & Employers | Funding Agencies | funding | O R C E A |
| Funding & Employers | Funding Approvals | sponsorships | O R C E |
| Funding & Employers | Agency Access | agency | O R C |
| Funding & Employers | Agreements | mous | O R C A |
| Tuition & Billing | Tuition & Balances | finance | O R C E A |
| Tuition & Billing | Funding Invoices | funding-invoices | O R C A |
| Tuition & Billing | Student Payment Center | student-payments | O R C E A |
| Settings & Connections | School Document Center | school-knowledge | O R C E A F I |
| Settings & Connections | Get Started | setup | O |
| Settings & Connections | Pilot User Access | pilot-access | O |
| Settings & Connections | Integrations & Connections | integrations | O R C |
| Settings & Connections | Campus Locations | campuses | O R |
| Settings & Connections | Saved Forms | templates | O |
| Settings & Connections | School Readiness | compliance | O R C A |
| Settings & Connections | Change History | audit | O R C |
| Settings & Connections | School Details | settings | O R C |

## Worker paths

Literal paths from the unchanged production Worker router. Dynamic subroutes are covered by source comparison.

- /api/academy-search
- /api/account/password
- /api/accounts/invite
- /api/ai
- /api/auth/activate
- /api/auth/login
- /api/auth/logout
- /api/auth/me
- /api/billing
- /api/billing/webhook
- /api/calendar/export
- /api/campus-intelligence
- /api/communications
- /api/communications/batch
- /api/compliance/roster
- /api/demo-feedback
- /api/diagnostics
- /api/employee-onboarding
- /api/employee-onboarding/documents
- /api/employee-onboarding/invitations
- /api/employee-onboarding/portal
- /api/files
- /api/health
- /api/integrations
- /api/intelligence
- /api/intelligence-actions
- /api/notifications
- /api/partner/admin
- /api/partner/me
- /api/partner/portal
- /api/payroll-report
- /api/punch-corrections
- /api/readiness
- /api/records
- /api/scheduled-workflows
- /api/student/admin
- /api/student/billing
- /api/student/exams
- /api/student/me
- /api/student/photo
- /api/student/portal
- /api/student/requests
- /api/student/resources
- /api/team-chat
- /api/timeclock
- /api/tpr/connection
- /api/tpr/submit

## Additional classroom finding

Student 360 and Take Attendance displayed a negative message for missing self-reported prior hours even where instructor sessions existed. Both shared panels now show the instruction-hour total first. Optional reported time remains excluded. The browser gate verifies both panels with a Yard student with historical classroom sessions and a current classroom roster.

## Historical records · targeted correction

Preserve the existing sidebar and department routes. In student records use Graduation for reviewed historical documents and current graduation blockers. In Grades use assessment history for prior course results and source-backed external assessments. Keep the current enrollment phase distinct from a reviewed certificate. The portal and Student 360 should report only the current student's evidence.

Acceptance uses a fictional administrator file upload, authenticated source review, duplicate rejection and student portal readback. A historical average must not generate an exam score. Check source access, independent sign-off, current student requirements and post-graduation scheduling separately. Production acceptance with authenticated employee and student sessions remains outstanding.

Academy One historical review shortcut

Managers can enter “Review graduation for” followed by a student number or name. The assistant shows the campus-scoped result, offers a choice for multiple matches and opens the existing Graduation tab. The shortcut records no grades or decisions. Search for graduation in Find a task or get help. The assistant now shows up to three common actions before the full searchable list and omits technical mode labels. Fictional Chrome exercised the search, student lookup, record link and original document form. Further human usability acceptance remains open.

## Mobile maintenance checkpoint · 2026-12-27

Production baseline 080c646b8e2fc678f6fec14d2cf3106768ade366, workflow run 52057015018. The shared header now reserves safe areas and 44 px controls. On phones tap Navigation, then the department name or adjacent arrow. All tools opens the authorized categories. The bell opens notifications. See the Live User Guide for recovery steps.

The release gate exercises a fictional Campus Manager with touch emulation and safe-area insets at 320, 375, 390, 414 and 430 px. Real iPhone Safari and Home Screen verification remain a field check. No migration or change to student evidence. Preserve the prior deployment and D1 checkpoint. See the mobile stabilization pull request for deployment evidence and outstanding limitations.

## 2026-12-27 · Task-first maintenance

Take Attendance now starts with the daily roster in the authorized campus scope. Choose the date, group and location, mark actual attendance, review the instructor and times, then save. Scheduled windows are informational only. Use History & reports for the original records and corrections. Other training tools remain in the workspace selector. Phone users can open Academy One from the header.

[Audit and fictional before/after captures](docs/task-first/README.md) cover the staff inventory. The release gate checks search, review, actual persisted duration and navigation to enrollment. Production rollback baseline is 1af6be7ecf8093c80e0f5cd60abcc4e9b53cb919. No new migration. Production evidence belongs to the associated pull request.

### Attendance review · 2026-12-27

Daily net entry, weekly review and individual history reuse student sessions. See [attendance field comparison](docs/ATTENDANCE-MAPPING.md) for evidence rules and pending authenticated PoliSchool review. No external write or migration. Release evidence belongs with the attendance-workflow PR.
