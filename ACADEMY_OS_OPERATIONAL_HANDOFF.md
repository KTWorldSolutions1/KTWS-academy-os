# Greensboro operational handoff

[Open Academy OS](https://academy.ktworldsolutions.com/) · [Inventory](ACADEMY_OS_MASTER_CAPABILITY_INVENTORY.md) · [Printable manual](docs/Master-User-Manual.pdf) · [Machine inventory](docs/capabilities.json)

## What are you trying to do?

Open Live User Guide. Search for a task, filter by department or task type, then choose a procedure. Use Walk me through it or Open to reach the destination. Your sign-in limits the results. Ask Academy One “How do I print a daily log?” or “How do I check training capacity?”

## Quick starts

- [Owners and executives](docs/quick-start/owner.md)
- [Campus managers](docs/quick-start/campus-manager.md)
- [Administrative assistants](docs/quick-start/administrative-assistant.md)
- [Enrollment specialists and recruiters](docs/quick-start/enrollment-specialist.md)
- [Classroom instructors](docs/quick-start/classroom-instructor.md)
- [Yard and road instructors](docs/quick-start/yard-road-instructor.md)
- [Finance and funding personnel](docs/quick-start/finance.md)
- [Student portal](docs/quick-start/student.md)

## Handoff checks

Confirm the enrolled roster and orientation schedule, authorized student access, employee activation, approved shifts and equipment readiness. Do not start a session against an unconfirmed record. Verify the live release with [health](https://academy.ktworldsolutions.com/api/health) and the deployment run before relying on the manual.

## Common points of confusion

- Classroom attendance opens Take Attendance. Weekly review and group printing are secondary controls.
- Reported classroom hours do not post a session. Correct dated evidence in attendance.
- Historical settlement is separate from money received. Check the ledger before retrying a payment.
- Management graduation is separate from regulatory evidence. Deferred items remain visible.
- Capacity belongs to Admissions & Enrollment. A projection does not reserve a truck.
- Digital Log is inside Academy One. A guide response alone cannot verify an operation.

## Maintenance

After changes, compare the guide with the controls, regenerate with node scripts/master-directory.mjs --pdf using Playwright Chromium, then run npm test. Verify the new release from the guide revisions panel. Keep credentials and student data out of screenshots.

# Campus managers

## Start here

Open [Academy OS](https://academy.ktworldsolutions.com/). Use your own private activation link within 30 minutes and set a password. Sign in with your username. For recovery contact the owner. Check the campus and date. On a phone open Navigation at the upper left.

## Daily

Check staffing, rotations, pending approvals and compliance exceptions. Assign coverage and collect Friday reports.

1. [Campus command](https://academy.ktworldsolutions.com/?surface=command) — Start with the date, campus, absences and urgent approvals. Assign a named owner to each unresolved item.
2. [Classroom attendance](https://academy.ktworldsolutions.com/?view=courses) — Confirm the roster, date and training group. Enter actual status and elapsed time. Review exceptions before Save Attendance. Reopen the date.
3. [Rotation board](https://academy.ktworldsolutions.com/?surface=board) — Check instructor coverage and vehicle conflicts before publishing a rotation. A booking cannot prove attendance.
4. [Training & Compliance → Trucks & Equipment](https://academy.ktworldsolutions.com/?view=fleet) — Compare ready equipment with outstanding defects and reservations. Remove unavailable vehicles from the plan.
5. [Admissions & Enrollment](https://academy.ktworldsolutions.com/?surface=enterprise&section=enrollment) — Expand Check training capacity. Set days, times, student demand and approved observers. Investigate zero instructor coverage before promising a seat.
6. [Students](https://academy.ktworldsolutions.com/?view=students) — Find the student by number. Compare Current Stage with dated evidence. Save authorized changes and refresh.
7. [Classroom attendance](https://academy.ktworldsolutions.com/?view=courses) — Review Training Hours. Separate confirmed classroom, driving and observation. Investigate unclassified balances before adding entries.
8. [Academy One](https://academy.ktworldsolutions.com/?surface=one) — Use Digital Log to review a confirmed block. The assigned instructor starts, pauses, changes activity, finishes and posts verified time once.
9. [Classroom attendance](https://academy.ktworldsolutions.com/?view=courses) — Open the attendance record and Print daily log & history. For groups use Weekly attendance and Print cohort logs. Verify dates before downloading the PDF.
10. [Campus command](https://academy.ktworldsolutions.com/?surface=command) — Use Management Override for documented school graduation. Confirm the effective date and track deferred evidence separately from licensing.
11. [Admissions & Enrollment](https://academy.ktworldsolutions.com/?surface=enterprise&section=enrollment) — Find the existing applicant before creating an enrollment. Check program, funding, cohort and orientation.
12. [Admissions & Enrollment → Classes & Dates](https://academy.ktworldsolutions.com/?view=classes) — Compare seats, assessed tuition, receipts, historical credits and balance. Investigate missing charges in the individual ledger.
13. [Executive & Automation → Friday Staff Reports](https://academy.ktworldsolutions.com/?view=weekly-staff-reports) — Confirm reporting dates and review staff submissions before preparing the campus report.
14. [Daily review](https://academy.ktworldsolutions.com/?view=closeout) — Reconcile attendance against posted sessions. Assign unresolved discrepancies, check tomorrow’s coverage and sign out.

## Weekly

Review staff reports, funding exceptions and the next week’s capacity.

## As needed

Document overrides and assign deferred evidence. Escalate any disagreement with a signed record.

## Before leaving

Reopen saved records and verify the date and result. If a save fails, preserve the draft and check the record before retrying. Assign follow-ups. Ask Academy One how to complete a procedure. Escalate missing permissions to the owner. Sign out of shared devices.
