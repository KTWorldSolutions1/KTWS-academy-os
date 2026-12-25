# Project Signature recovery • 2026-12-25

Live health before recovery matched 230cf03db55c1de255aec5f0b93d7070567e1a32. Worker version 80eb7523-600d-4218-9bc1-7b2451d02124 served 100%. The last successful pre-Signature production run used 113401aa267643e6de1fc177532c704640fed067. The intervening 9450646 was documentation.

A scoped SELECT preceded the D1 bookmark and export. An authenticated AES-256-GCM copy was decrypted, byte-compared with the export and restored into isolated in-memory SQLite. Integrity returned ok and foreign_key_check returned no rows. The plaintext export was removed. Restricted local recovery files are excluded from Git. The key is a separate owner-only file on the same machine. This verifies database recovery locally. Offsite custody, object storage recovery and a live D1 restore were not exercised.

## Attendance investigation

The daily roster intentionally uses current phase and excludes withdrawn and graduated students. The Signature home also excludes returners from active counts. Neither is a historical register. The redesigned shell hid campus scope, section shortcuts and account tools. The underlying attendance selector, calculations, D1 schema and Worker routes were unchanged. The records API still projects student sessions by role and campus. A separate read-only register now uses all authorized students in the selected scope, across cohorts and lifecycle states. It applies existing correction and void rules. Instruction hours exclude observation. Theory assessment and sign-off remain independent.

Compared all student classroom session IDs, attendance statuses and hours from available audit snapshots to retained sessions. No missing matches found. Some students have genuine gaps in Academy OS. No safe reconstruction from status, roster or historical averages was possible. Compare against signed paper evidence and PoliSchool before audited correction. Some audit rows lack snapshots. Repository reports omit private reconciliation results. No student record, exam, training time or compliance evidence was edited during the investigation.

## Recovery procedure

Legacy /?classic=1 links now resolve to Signature; there is no alternate live staff shell. For an isolated presentation issue, use the authorized page directly in Signature and record the reproducible defect for a reviewed correction. For a failed rollout confirm the currently serving version, pause new releases, and roll the Worker back to 80eb7523-600d-4218-9bc1-7b2451d02124 via Cloudflare. Recheck health against 230cf03, anonymous denials and authorized attendance. That version still has the original Signature issue. Follow with a reviewed code correction through the quality gate. Preserve additive schema. For data damage capture a fresh bookmark and export first. Recover to an isolated database, compare revisions, files and audits with newer legitimate writes and obtain management review before targeted recovery. Never reset, reseed or restore over live writes automatically.

## First corrective release

GitHub quality 51847828000 and production 51847991449 succeeded for 398e54cf9e163d5033abb1a44abae60b7e7c0fdc. Health matched. Worker 72d49466-5373-4b7a-ba87-1daf0e8b2ee5 served 100%. A second encrypted restore after deployment matched all pre-release records, audit rows and payments. Production browser acceptance compared each signed-in classroom history against D1 in both workspaces, including attendance date, state, hours and per-student totals. All matched.

Follow-up investigation found that the optional reported-hours field was empty even for students with dated sessions. Two shared components displayed ambiguous negative messages. Student 360 and Take Attendance now lead with recorded instruction and label separately reported values only when present. No calculation or source evidence changed. For this follow-up, roll back to 72d49466-5373-4b7a-ba87-1daf0e8b2ee5 and recheck health against 398e54c if required.
