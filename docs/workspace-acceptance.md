# Workspace acceptance

Use isolated synthetic data for write tests. Build the server with `npm run build` and run `npm test`. Run the Monday smoke on that build, then `npm run build:cloudflare` to enable the Signature assets for browser testing. Both browser scripts expect a local Chrome executable in `ACADEMY_BROWSER_EXECUTABLE`. Set `ACADEMY_MONDAY=1` to run the fixed-date rehearsal.

With an empty private directory in `SIGNATURE_REVIEW`, run `ACADEMY_ALL_MODULES=1 node tests/signature-browser.mjs` to visit every authorized page for each synthetic staff role in the one Signature workspace, including legacy URL normalization. The regular browser gate checks menus, search, legacy-link normalization, mobile attendance, student history, individual group windows and instructor navigation. A route check verifies rendering and access. Use the corresponding domain tests to verify decisions, writes and saved evidence.

## Acceptance criteria

- Direct page requests resolve through the role-filtered page catalog. The API enforces record scope.
- A published group window is visible only for a listed student at the same campus. Closures, withdrawals and drafts suppress windows. Individual lessons, vehicle clearance and credited attendance remain separate.
- A new theory sign-off requires a configured classroom goal. Keep historical evidence intact.
- Resolve ambiguous staff identities before activation. Use the existing employee row and owner-controlled one-use link. Verify personal sign-in independently.
- Store real-world reconciliation evidence outside source control. Never attach live browser captures to CI.
