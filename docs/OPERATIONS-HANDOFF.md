# Academy OS production operations

Confirm the release field at /api/health against the successful main deployment in GitHub Actions. Record the deployment run, full SHA and recovery artifact in the pull request. After verification, preserve the baseline and limit changes to reviewed operational fixes. No database migration is required for this release. Revert application changes through a reviewed PR. Use the protected pre-deployment database checkpoint only after investigating data impact and preserving any later activity.

## Start here

Sign in, confirm the campus and open Live User Guide. Select the relevant job, then a procedure. Follow its steps, open the linked workspace and confirm the result in the original record. Access follows the signed-in account. A job guide does not grant permissions. For assistance use Alt+J and ask “What does this page do?” Check for existing work before retrying a save.

- Owners and executives review campus exceptions, escalations and weekly results.
- Campus managers check coverage and the rotation board, resolve assigned approvals and review staff reports.
- Administrative assistants log visitors and correspondence, check appointments and follow up on missing documents.
- Enrollment specialists and recruiters search for an existing prospect, resume the application and confirm the enrollment handoff.
- Classroom instructors confirm attendance, review assessments and close out the day.
- Yard and road instructors check equipment and assignments, record actual individual turns and sign after review. Submit corrections for independent review.
- Finance and funding personnel match sponsor authorization to invoices and receipts. Investigate differences before posting.
- Fleet personnel check availability and defects before dispatch.
- Student services review the student file, supporting evidence and placement follow-up.
- Students open the portal guide and review their own records. Report errors through the appropriate review channel.
- System administrators verify account scope, campus settings, integration health and audit history.

Do not infer delivery, certification, payment or regulatory acceptance from a draft or local save. Treat provider functions as unavailable until their authorized connection and result have been verified.

## Guide maintenance

Review changed screens, permissions, service behavior and commands against lib/live-guide.ts, the student portal guide and Academy One examples. Edit affected steps, role paths, links and revision history. Regenerate the action inventory with node scripts/one-coverage.mjs. After review run node scripts/guide-check.mjs --reviewed and inspect docs/live-guide-review.json. Commit the snapshot with the code. npm test checks coverage and fails on unreviewed application changes. Use ACADEMY_GUIDE_LINKS=1 with tests/signature-browser.mjs to exercise the staff destinations. Check portal access separately. A passing snapshot check cannot establish procedural accuracy. Verify the deployed guide version against the release before sign-off.

## Mobile maintenance checkpoint · 2026-12-27

Production baseline 080c646b8e2fc678f6fec14d2cf3106768ade366, workflow run 52057015018. The shared header now reserves safe areas and 44 px controls. On phones tap Navigation, then the department name or adjacent arrow. All tools opens the authorized categories. The bell opens notifications. See the Live User Guide for recovery steps.

The release gate exercises a fictional Campus Manager with touch emulation and safe-area insets at 320, 375, 390, 414 and 430 px. Real iPhone Safari and Home Screen verification remain a field check. No migration or change to student evidence. Preserve the prior deployment and D1 checkpoint. See the mobile stabilization pull request for deployment evidence and outstanding limitations.
