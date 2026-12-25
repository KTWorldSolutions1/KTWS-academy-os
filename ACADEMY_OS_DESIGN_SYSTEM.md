# Academy OS 3.0 · Signature Edition

Incremental release, December 25, 2026. The flagship screens use the existing React application, permissions and data services.

## Review and recovery

Open [the standalone review](release-recovery/signature/Signature-Review.html) on the development Mac. The file contains 17 real Chrome captures of fictional records. The screen selector and viewport choices work offline. The gallery is a screenshot viewer. To exercise the application, use the existing isolated local environment and its authorized test account. With the independent API running on port 3000, use a separate terminal for the loopback Vite client.

```sh
VITE_SIGNATURE=1 npm run dev
```

Keep the existing origin and authentication restrictions. If the independent server requires same-origin requests, build and run the local client and server together instead.

```sh
VITE_SIGNATURE=1 npm run build
npm start
```

Open the configured loopback origin. For same-origin sample testing, tests/signature-browser.mjs starts an isolated temporary server, provisions fictional accounts, drives Chrome and cleans up its database. Set SIGNATURE_REVIEW to an existing private screenshot directory, ACADEMY_BROWSER_EXECUTABLE to Chrome and NODE_PATH to a temporary Playwright installation. ACADEMY_MONDAY=1 selects the test clock. AXE_SCRIPT optionally points to axe.min.js. The app has no dependency on these test packages.

Cloudflare defaults to VITE_SIGNATURE=1 on the school host. Use VITE_SIGNATURE=0 to build the classic interface. Standard local builds require opt-in. The shell targets authorized Greensboro owners, managers and instructors. Use /?classic=1 to revert in this tab and /?signature=1 to restore. The server remains authoritative for campus permissions.

A source checkpoint before this design phase is in the Git-ignored release-recovery/signature directory. Verify from the project root with `shasum -a 256 -c release-recovery/signature/monday.sha256`. Extract monday.tar.gz into a new empty directory to compare or recover the 395 tracked and nonignored files, including uncommitted Monday changes. The base commit is recorded in base. Keep the archive local. It excludes Git metadata, ignored data, credentials in environment files, build artifacts and dependencies. It provides no D1 recovery. The preview directory contains the opt-in frontend build. The regular dist directories have been restored to the default build.

## Brand evidence and tokens

The starting references were the [school website](https://lonestar-tda.com/), [official mark](https://lonestar-tda.com/wp-content/uploads/2025/03/image-1-300x107.png), docs/LONE-STAR-OWNER-DEMO-BRAND.md, public/favicon.svg, school icons, event artwork and existing Academy styles. The full mark retains the black wordmark, blue star, descriptor and aspect ratio. Chrome sampled the two most frequent fully opaque colors from the actual PNG. Use a clear white background and the existing app icon when collapsed. Preserve a quiet perimeter.

| Purpose | Values | Basis |
|---|---|---|
| Mark | #231F20 and #0171BB | Opaque lettering and star pixels |
| Architecture | #07182D and #12365F | School website navy and blue |
| Action | #0069A5, #0067A2 and #78CCFF on dark | Star-derived accessible variants |
| Neutral | #F5F7F9, #FFFFFF, #C9D2DC, #526276, #101D2C | Cool silver, paper, dividers, labels and ink |
| Positive and hold | #146551 and #974719, dark #70DFBF and #FFC090 | Functional colors with written state labels |
| Focus | #D57400 | Visible keyboard indicator |

These are implementation choices anchored to the observed assets. No corporate standards manual was supplied. Retain internal review scope until mark usage is approved for release.

## Type and layout

Self-hosted Barlow Condensed Bold provides short display headings, operational times and numerical emphasis. IBM Plex Sans variable provides compact readable controls, names and body text. Both fonts include their OFL license files in app/signature. Default body 15px, labels 11–14px, section titles 26–32px, feature titles 34–86px. Form controls and time labels retain distinct shapes and tabular alignment.

The desktop rail is 238px or 76px collapsed. A 72px utility bar holds campus, identity, search and notifications. The flagship overview uses a single photographic masthead with an angled crop, a divided metric line and unequal columns for timeline and exceptions. Tables and rows use fine rules and left alignment. A current block receives a colored edge and text. The schedule uses four time columns and a separate area for off-pattern starts. Mobile stacks time groups in order. The dossier is a native dialog with three task groups and expandable attendance entries.

| Breakpoint | Adaptation |
|---|---|
| Above 1180px | Full rail, multi-column operations, four scheduling lanes |
| 951–1180px | Compact header, narrower rail and two lanes |
| At most 950px | Drawer navigation, one main column, fixed mobile shortcuts |
| At most 700px | Stacked sign-in, compact mark, one scheduling lane and full-width dossier |
| Below 370px | Tighter utility spacing |

## Components and journeys

- Entry.tsx frames the existing login and activation controls. Password recovery follows the existing school-issued link workflow. Token cleanup happens after mount so a suspended first render cannot consume the link.
- Shell.tsx receives the server-projected records and role, preserves the existing tools, and hosts profile, department navigation, campus scope, appearance, command search, notifications and Ask Academy. Ctrl/Command K opens search. Escape closes the drawer. Browser history restores Signature navigation. The original interface remains available for workflows outside this review.
- Surfaces.tsx provides Day, Timer, Board and Dossier. Current blocks are based on confirmed assignments and campus time. Staff controls save through the existing API. Refresh retrieves current data, while the timer shows elapsed time from a recorded start. There is no live server push guarantee. Driving, observation, recorded participation and locally reviewed evidence remain distinct. No new certification or credit logic is introduced.
- The board permits management to move saved drafts only. Dragging and the labeled select use the same confirmation, two-hour destination, validation, revision checks and save. Existing dispatch handles creation, revisions and publication. Confirmed plans retain existing protections.
- The instructor view prioritizes named assignments, stationary-only session actions and attendance, skills and closeout. Existing forms handle detailed entry. Compact controls and the mobile dock provide direct access. No device interaction while driving.
- The dossier provides contextual training, evidence and journey views and links to Student 360. Unavailable evidence remains unavailable. Existing tools retain their own domain-specific layouts and validation.

## Departments

01 Command emphasizes exceptions and the daily timeline. 02 Instruction prioritizes the current block and board. 03 Admissions links to leads and enrollment. 04 Workforce links to the staff time clock. 05 Assurance links to TPR readiness. 06 Intelligence links to the briefing. Familiar department and tool names remain in All tools. Permission filtering determines visibility. Student, partner, payment, HR and other service workflows keep their existing access controls. The first review deliberately stops before redesigning all department interiors.

## Themes and accessibility

Signature Light uses paper and navy. Signature Dark uses deep blue surfaces, cool text and a brighter star accent. Outdoor High Visibility uses black text, white surfaces, stronger dividers, enlarged controls and removes the masthead image. System follows the device color preference. Appearance and guided hints are stored locally. Reduced-motion preferences suppress transitions. Use written status, keyboard equivalents, focus indicators and confirmation before timed or scheduling changes. Standard and Guided Mode share the same permissions and actions.

The current target is WCAG 2.2 AA. Automated checks covered the login, light/dark command, dossier, phone board, instructor phone and outdoor states. A clean automated scan cannot establish conformance. Physical iPhone/Android, VoiceOver/TalkBack, large text, direct sunlight, low bandwidth and representative staff task testing remain acceptance work.

## Photography and loading

The image is [Bhargav Panchal’s highway photograph](https://unsplash.com/photos/two-semi-trucks-driving-on-a-highway-P0bVatS8Jdw), distributed under the [Unsplash License](https://unsplash.com/license). It depicts general trucking scenery, with no claim that it shows the school fleet. Use approved campus material or documented licensed photography, avoid student identifiers and maintain clear text separation. The single 1800px local JPEG is reused by the entrance and masthead. Both surfaces are lazy-loaded, with local font files and no client dependency on a remote image service.
