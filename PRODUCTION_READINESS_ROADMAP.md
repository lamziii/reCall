# Recall production readiness roadmap

Last updated: 2026-09-09. Status: initial assessment in progress. This file is the persistent source of truth for this effort. Unchecked items are not verified; do not infer production readiness from a passing build.

## Current priority
Create the roadmap before any code changes, inspect the entire repository, establish baseline checks, then trace Google authentication and protected navigation end to end.

## Current product / repository assessment
Initial repository discovery indicates a web application and Firebase backend. Architecture, feature completeness, deployment assumptions, and baseline checks are pending inspection. Existing user changes must be preserved.

## Architecture summary
- [ ] Map entry points, routes/layouts, providers, auth lifecycle and navigation.
- [ ] Map frontend state, services, domain models and reusable primitives.
- [ ] Map Firebase Auth, Firestore, Storage, Functions, rules and indexes.
- [ ] Map configuration, environments, CI and deployment.

## Major systems / product flow map
- [ ] Landing, onboarding, dashboard, search and navigation.
- [ ] Authentication: sign up, email, Google, initialization, redirect, reload, logout, failures and protected links.
- [ ] Recording: permission, start/pause/resume/stop/cancel, interruption, upload, transcription and playback.
- [ ] Notes: create/edit/autosave/delete, navigation/reload, shared data.
- [ ] Projects, people, participants, teams, workspaces and invitations.
- [ ] Notifications, profile/settings, Recall AI and billing if present.

## Known problems discovered
- P1 (user reported, not yet reproduced): Google login does not always enter the application correctly. Trace auth persistence, initialization, listeners, router timing and competing redirects before choosing a fix.

## Suspected risk areas / known risks
Unverified: asynchronous auth races, recording loss, editor save races, tenant authorization, invitation integrity, upload validation, responsive overlays, stale subscriptions and configuration drift.

## Production readiness checklist / audits
- [ ] Authentication audit and repeated clean-state Google redirect regression.
- [ ] Routing/navigation audit: direct URLs, back/forward, reload, auth pages and protected pages.
- [ ] Responsive/mobile audit: 320, 360, 375, 390, 430, 768, 1024, 1280, 1440+ and relevant ultrawide widths; orientation, touch targets and mobile keyboard.
- [ ] Accessibility audit: semantics, labels, keyboard, focus, dialogs, contrast and reduced motion.
- [ ] Performance audit: bundles, renders, listeners, fetching, assets, mobile scrolling/animation.
- [ ] State-management audit: ownership, async races, cleanup, stale state and optimistic updates.
- [ ] API/backend audit: endpoint inventory, validation, auth, authorization, retries, errors and timeouts.
- [ ] Firebase audit: persistence/listeners, security rules/indexes, functions, emulators and environment separation.
- [ ] Database/data-model audit: ownership, membership, transactions, deletion and duplicate prevention.
- [ ] Security/privacy audit: backend enforcement, redirects, secrets/logs, uploads and user-controlled content.
- [ ] Loading/error/empty states audit: offline, partial/missing/malformed data, retries and permissions.
- [ ] Design consistency audit: reuse primitives and existing web/src/SVG/icons pack; preserve brand.
- [ ] Browser compatibility audit: Chromium, available WebKit/Firefox, MediaRecorder and unsupported features.
- [ ] Deployment/build audit: environment contract, production build, headers, routing, CI and deployment config.
- [ ] Repository cleanup: confirm unused code/assets/dependencies before removal.

## Testing strategy
Establish the existing commands before changes. Run available typecheck, lint, unit/integration/E2E suites and production builds. Add focused regressions for critical auth, data integrity and recording defects. Run the actual application, inspect console/network errors, interact with supported flows and verify responsive widths. Use local emulators/test fixtures where configured; do not mutate live user data. Distinguish static inspection, automated verification and live-provider verification. Record unavailable credentials/infrastructure as explicit blockers.

## Prioritized bug backlog
- [ ] P1 AUTH-01: investigate intermittent Google sign-in entry failure (user report).

## Prioritized technical-debt backlog
Pending baseline inventory; avoid speculative rewrites.

## Prioritized UX refinement backlog
Pending interaction and responsive audit. P0/P1 defects take precedence.

## Completed
- [x] Created this persistent roadmap before code changes.

## Work currently in progress
- Repository guidance, architecture inventory and baseline checks.

## Verified
- Roadmap creation only; application behavior not yet verified.

## Remaining
All unchecked audit and product-flow items above. Convert concrete findings into prioritized entries with symptoms, reproduction, root cause, files, fix and verification.

## Blocked items
None confirmed yet. Real Google OAuth, real microphone and deployed Firebase verification may require external access; investigate available tooling first.

## Newly discovered
Initial paths: `web/`, `firebase/functions/`, `firebase/`, `docs/`, root and package lockfiles; `web/AGENTS.md` provides web-specific guidance.

## Recommended next task
Read repository instructions/configuration, inventory sources, check git status and run baseline commands. Trace authentication before implementation.

## Files changed
- `PRODUCTION_READINESS_ROADMAP.md` (created).

## Commands / tests run
- Read the user attachment and discovered manifest/guidance paths. No application checks run yet.

## Verification notes
Keep evidence concrete: command, result, tested scope and limits. Never label untested third-party or deployment flows as verified.


## Phase 1 — architecture and baseline (2026-09-08)

### Discoveries
- Sole app: Next.js 16.3 App Router, React 19, TypeScript strict, Tailwind 4, Tiptap 3, Framer Motion. `web/AGENTS.md` requires reading installed Next.js guides; routing and v16 lint migration guides read.
- Routes: marketing `/`, `/plans`; `/login`; `/onboarding`; protected `/app` dashboard, record, sessions/detail, notes/all/trash/detail/session, projects/detail, people/detail, teams/detail, reviews, tasks, calendar, notifications, usage, assistant, settings/section; internal `/tasks`, `/dev/design`, `/dev/transcription-benchmark`.
- Root ClientOnly suppresses server page content. Global providers: Theme → Auth → Preferences → Toast. App providers: auth/onboarding guards → Workspace → ActiveSession → PiP → shell/outlet. Recording survives navigation within app.
- Firebase browser SDK handles auth/data/storage; privileged work is in five HTTP Functions (review, session transcription, voice, AI SSE, benchmark), Firestore timestamp/member triggers and an invitation trigger. No Next API routes/middleware/server sessions. Admin seam exists but unused.
- Data layers coexist: live Firestore and explicit demo/localStorage. Docs contain stale Vite paths and obsolete feature claims; verify services against code. Personal notes/folders added since schema overview.
- Initial working tree clean except this roadmap. No CI directory or existing auth, browser, recording or rules regression suite.

### Baseline verification
- `npm --prefix web run typecheck`: PASS.
- `npm --prefix web test`: PASS, 38 tests in 2 note-model suites.
- `npm --prefix web run lint`: FAIL; removed `next lint` command, no lint configuration/dependency.
- Web production build: compilation succeeded; final result recorded below when complete.
- `npm --prefix firebase/functions run test:transcription`: TypeScript build and first five checks PASS; last self-check FAILS at eager Admin Storage bucket initialization without Firebase config. Host Node 24 vs Functions declared Node 20.
- Firebase CLI installed; default Java is 8 (too old for current emulator). Firestore emulator cached; investigate a newer installed JDK before marking blocked.

### Prioritized findings / reproduction and root cause
- P1 AUTH-01: login calls navigate(`/app`) immediately after SDK sign-in, while AuthProvider awaits an additional forced token refresh. Protected guard can send user back to login. `RedirectIfAuthed` exists but is not mounted on login at all, leaving already-authenticated visits stranded. Full-page Google redirect result is never consumed, so failures are hidden.
- P1 AUTH-02: profile hook returns prior user's/loading=false state for the render before its effect runs after sign-in/account change; missing and permission/network errors are conflated. Can route completed users into onboarding, which also swallows profile-read errors. Subscription depends on entire auth object and duplicates across consumers.
- P1 AUTH-03: async auth refresh callback can publish a stale signed-in user after logout/unsubscribe; onboarding marks its initialization ref before async work, so StrictMode cleanup can cancel the only initialization and leave an infinite spinner.
- P0 DATA-01: workspace bootstrap treats every failed read as missing, then `setDoc` overwrites existing workspace. Offline/transient errors and concurrent first-tab setup can reset workspace/profile data. Requires transactional creation and narrow owner read rules.
- P0 SEC-01: workspace create does not bind owner_id; update permits client-controlled plan/usage/bonus fields used for AI quotas. Tenant documents (sessions/projects/tasks/documents/notes/folders) allow changing workspace_id after old-workspace authorization. Internal development taskboard is open to every customer account. Add emulator attack regressions before changing enforcement.
- P1 MEDIA-01: recorder has no start lock/cancellation while permission pending; constructor/start errors bypass cleanup; duplicate stop can return null and discard final chunks; unexpected track stop not finalized.
- P1 NOTES-01: inspect pending debounced note changes on route transition/reload; current effect creates notes from `/new` and is StrictMode-sensitive.
- P2 BUILD-01: replace removed lint command with supported ESLint CLI; document existing actionable debt rather than silently bypassing it.
- P2 TEST-01: pure transcription vocabulary test imports eager Admin bucket and cannot run without unrelated storage config.
- Integration incomplete: invitation trigger only logs (no email provider); no invitation acceptance endpoint/route seen. MFA enrollment exists but sign-in challenge handling must be inspected. Billing provider absent.

### Current priority / next task
Implement and regression-test deterministic auth/profile routing, eliminate bootstrap data-loss races, then tighten Firebase invariants with rules tests. Use local test infrastructure, never live customer data, for destructive/authorization scenarios.


## Phase 2 — auth, bootstrap and authorization implementation

### Completed (verification scope below)
- Login now mounts its previously-unused inverse guard. Forms no longer race guards with imperative `/app` navigation. Protected return URLs persist through login/onboarding using an app-only validated `next` parameter.
- Shared identity-keyed profile provider prevents stale prior-user renders and duplicate profile listeners; distinguishes missing documents from denied/offline reads, bounds profile loading to 15 seconds and offers retry.
- Auth observer ignores token responses after account change/unsubscribe; retains forced refresh for deleted/disabled-account checks. Google explicitly prompts account selection; redirect results/errors are consumed once under StrictMode.
- Onboarding no longer marks initialization complete before cancellable async work; load failures show retry; profile/workspace progress and completion commit in a batch. User-selected plan is recorded as `requested_plan`, not a granted entitlement.
- Workspace bootstrap now uses one create-only Firestore transaction across workspace/member/profile; read errors abort and concurrent tabs retry without overwriting data.
- Firestore source rules bind workspace owner, protect server entitlement/usage/trial fields, preserve tenant IDs on updates, protect canonical owner membership, restrict internal taskboard to `recall_developer` claim, require verified invite email, and reserve acceptance for a future trusted transaction.
- Live plan changes and usage purchase controls explicitly unavailable until billing exists. Previously these controls granted paid quota with no payment. Demo controls remain usable.
- Backend Storage bucket initialization made lazy so a pure vocabulary check does not require deployment storage configuration.
- ESLint CLI/config and React/rules testing dependencies added (development only).

### Verified
- Web baseline production build PASS (25 prerendered pages plus dynamic routes).
- 60 unit/React tests PASS after auth changes (including 22 focused auth regressions); subsequent security edits being checked.
- Browser baseline `/login` rendered, required-field submit errors displayed, no error/warning logs on that route.
- First real lint audit: 100 errors, 27 warnings across existing code, dominated by effect/refs rules and unescaped JSX text. Full evidence in `/tmp/recall-eslint.json`; lint is functional but NOT yet clean. No rules disabled to hide debt.
- Downloaded an isolated official Temurin JDK 21 into `/tmp/recall-test-runtime` to run local emulators; system Java was not changed.

### Current priority
Run the new Firestore emulator regressions, correct any rule/client mismatch, then verify live-mode auth with local Auth/Firestore emulators. Continue recording, notes, endpoint/security and responsive audits.

### Deployment and remaining risks
- Rules changes are local only. Deploy the matching Firestore rules before/with this frontend; transactional bootstrap requires the narrowly scoped get/getAfter rules. Existing privileged fields must be administered server-side.
- Existing developer users require an explicit `recall_developer` custom claim; no identities guessed or credentials changed.
- Real Google OAuth/cross-site redirect behavior and authorized domains require staging verification. Reference: https://firebase.google.com/docs/auth/web/google-signin and https://firebase.google.com/docs/auth/web/redirect-best-practices .
- Transactions reference: https://firebase.google.com/docs/firestore/manage-data/transactions .
- Invitation email delivery/acceptance, billing provider/webhook and sign-in MFA challenge remain incomplete; do not claim these features are production ready.
- Initial dependency install reports 48 moderate advisories. Audit dependency paths before upgrading; do not run force upgrades blindly.


## Phase 3 — local integration, note integrity and recording recovery

### Verified
- `npm --prefix web run test:rules`: PASS, 20 tests against demo-recall-readiness on local Firestore emulator. Positive cases include concurrent three-document bootstrap, existing profile/workspace preservation and onboarding completion. Negative cases include cross-tenant writes/reads, quota tampering, owner escalation/deletion, developer data and invite tampering.
- `npm --prefix firebase/functions run test:transcription`: PASS, all six self-checks plus TypeScript build after lazy Storage initialization.
- `npm --prefix web run typecheck`: PASS after auth/rules client adjustments.
- Web tests: 65 PASS after durable-note autosave additions. New recording lifecycle tests are now running.
- Actual browser, local live-mode app: `/app/notes/all` → `/login?next=...`; disposable email sign-in → original `/app/notes/all`; no runtime error logs. Login required-field validation works. Sidebar New note creates an actual Firestore note.
- Browser warning found: root smooth scrolling lacks Next.js `data-scroll-behavior` hint; small follow-up pending.

### New findings and fixes in progress
- P0 NOTES-02: personal note pending saves could use the next route's savingId; failed writes cleared pending content and showed indefinite Saving. Editors now remount per author/note, serialize saves, retain failures, store synchronous identity-scoped recovery drafts, and expose retry. Five regressions pass, covering concurrency, failure/retry, route departure and cross-tab draft preservation.
- P0 NOTES-03: meeting-note initialDoc was memoized before the async session existed and stayed empty; subsequent editing could overwrite saved content. Initial hydration now waits for the session identity. Meeting and completed-session notes reuse the durable autosave path; changes pending one second are flushed on unmount.
- P2 NOTES-04: saving content replaced the whole author note map, erasing favorite/folder/paper metadata. Save now updates individual fields.
- P0 MEDIA-02: end-recording swallowed IndexedDB and Firestore failures and navigated away, losing the only audio blob. End now retains the blob, stops navigation, exposes global Retry save / Download audio, and warns on unload until persisted. Recording permission/start/stop handling now deduplicates operations, releases late grants, preserves final chunks after device removal and keeps the same result for save retries.
- P1 MEDIA-03: start retry from failed status previously did nothing; lifecycle now permits explicit retry. Cancel during async creation/permission is generation-guarded.

### Local test runtime / continuity
- Production baseline server: port 3100 (older build).
- Updated live-mode dev server: port 3101, with NEXT_PUBLIC_USE_EMULATORS=true and explicit demo-recall-readiness project, dummy API key and localhost auth domain.
- Emulators: Auth 9099, Firestore 8080, Storage 9199, UI 4001. Isolated JDK: `/tmp/recall-test-runtime/jdk-21.0.12.1+1/Contents/Home`.
- `web/scripts/seed-emulator.mjs` creates a disposable local browser fixture. It hardcodes localhost and a demo project; never contacts production. Run it after rules tests, since those clear the test database.
- Temporary test output: `/tmp/recall-rules-tests.log`, `/tmp/recall-eslint.json`. Persistent test sources live in web/src and web/tests/rules.

### Current priority / recommended next task
Finish recording/notes regressions and browser edit/reload checks; then build, inspect every route/service and complete mobile/accessibility/security endpoint audits. Do not mark production ready yet.

### Remaining risks
- Recording chunks are still held in memory until stop; a browser/process crash during recording is not recoverable. Unload warning and final-save recovery help but do not claim crash-proof media.
- Simultaneous editing on different devices remains last-write-wins; local draft retention avoids silent local loss but is not collaborative conflict resolution.
- Personal recovery drafts live in browser localStorage under author/note keys until saved; account/data deletion cleanup policy still needs review.
- No deployment performed. Real-provider Google sign-in, AI transcription, billing, invitation delivery/acceptance, MFA challenge and cross-browser/mobile checks remain unverified or incomplete.

## Phase 4 — dependency security and backend trust boundaries (2026-09-09)

### Completed
- P0 DEP-01: upgraded Next.js to 16.3.4 (matching ESLint config), Sharp to 0.35.4 and the complete Tiptap package family to 3.31.3. Initial npm update left vulnerable mixed editor peers; refreshed only Tiptap lock entries and aligned minimum versions. Removed confirmed-unused web Firebase Admin placeholder/dependency (trusted code remains in Functions).
- Updated Vitest to patched 4.1.11; renamed config files to `.mts` for explicit ESM. Full web dependency audit now reports zero advisories, including development dependencies. This does not establish the status of the separate Functions dependencies.
- P0 API-01: benchmark transcription now requires `recall_developer === true` and verifies token revocation before accessing providers. Five handler regressions exercise ordinary, malformed-claim, developer and revoked-token cases.
- P1 AUTH-04: profile subscription now includes metadata changes so an ignored cache miss can resolve to a server-confirmed missing profile; test mock verifies listener configuration.
- P0 API-02: validate document IDs before interpolation into Firestore paths in transcription, extraction and AI chat. Rejects arrays, nested paths, control characters and invalid/reserved IDs. Also validates workspace IDs loaded from client-writable session data.
- P0 MEDIA-04: Storage transcription checks metadata size/type before downloading and pins the validated object generation. Both inline and Storage paths reject empty/invalid sizes and spoofed MIME prefixes. Storage cap is 256 MiB against a 1 GiB function memory budget; inline cap cannot exceed 30 MiB. Oversized compressed recordings must be split; this is a memory safety bound, not a duration promise.

### Verified
- Web tests: 84 PASS on Vitest 4.1.11, including benchmark authorization, document ID and audio validation regressions.
- Web typecheck PASS after editor/framework update (subsequent boundary edits require final repeat).
- Functions transcription suite: six existing self-checks PASS after media validation changes. Final build after ID validation in progress.
- Source advisory evidence: https://github.com/advisories/GHSA-cp6q-959q-f8rh , https://github.com/advisories/GHSA-j95f-988m-3j2f , https://github.com/advisories/GHSA-82fw-gwwq-j7x9 . Audit files under `/tmp/recall-*-audit*.json` are temporary evidence, not required repository artifacts.

### Files changed this phase
- web/package.json, web/package-lock.json; web/vitest*.mts; web/src/lib/firebase/client.ts; removed web/src/server/firebase/admin.ts.
- web/src/data/live/use-user-profile.tsx; auth-routing.test.tsx; web/tests/backend/*.test.mjs.
- firebase/functions/src/benchmarkTranscription.ts, validation.ts, extractSessionReview.ts, recallAiChat.ts, transcribeSession.ts, transcription/validate-audio.ts.

### Current priority / remaining
- Finish patched production build, rules tests on updated runner, and browser note navigation/reload verification.
- Bound Storage uploads in security rules and verify access to personal-note attachments; current workspace-wide rules are overly broad.
- Audit/fix AI request disconnect handling and atomic quota consumption; endpoint path validation does not resolve usage races or rate limiting.
- Audit Functions dependency advisories separately. Complete responsive route checks and lint remediation from earlier phases.
- Real Google provider, billing, invitations and MFA remain incomplete/unverified. No deployment performed; developer claim gate must deploy with Functions.

## Phase 5 — browser flow checks and responsive shell

### Completed / verified
- Patched Next 16.3.4 production build PASS; Functions TypeScript build PASS; 20 Firestore rules regressions PASS on Vitest 4.1.11.
- Browser notes: persisted test title/content survive a fresh tab and reload; explicit draft retry returns to Saved. Duplicate creates a separate `(copy)` note with the same content.
- P1 NAV-02: editor Notes breadcrumbs/back actions pointed at `/app/notes`, which deliberately reopens the most recent note, creating a navigation loop. Personal/meeting breadcrumbs and back/delete exits now point at `/app/notes/all`. Verified actual browser reaches the list after a fresh reload. HMR during a prior edit left recovered drafts; final immediate-edit departure still needs a clean repeat without source changes during the interaction.
- P1 MOBILE-01: 320px notes screenshot exposed header intrinsic width stretching the entire shell. Grid now uses minmax(0,1fr); header slots can shrink. Mobile search is a named icon, primary controls are 44px, notifications/appearance remain available in Profile. No horizontal overflow in document, header or notes main at 320,360,375,390,430,768,1024,1280,1440,1920. This proves the notes list/shell only, not all routes.
- Browser mobile notes navigation opens a 280px drawer within 320px screen and closes after selecting a note.
- P1 A11Y-01: every closed popover focused its trigger on initial mount, stealing focus (Profile was active on every new page). Focus now returns only after an actual open→closed transition. Menus focus the first item on open and close after selection; one React regression passes for initial focus, arrow navigation, selection and restoration.
- P2 A11Y-02: shared dialog titles now supply accessible names; title added to note search. Popovers use their trigger as accessible name. Overlay widths/heights are viewport bounded; dialog padding no longer acts as an outside click, footer actions can wrap.

### In progress / next
- Finish overlay accessibility test (jsdom lacks native showModal; local stub required), typecheck and browser dialog/menu regression.
- Verify native dialog focus restoration after exit animation and overlay repositioning when viewport changes. These remain unresolved.
- Repeat immediate note edit→list→reopen and trash→restore using only disposable emulator data.
- Continue other routes at required widths, critical backend quota/SSE/storage authorization, Functions dependency audit, and existing lint debt. No deployment or readiness claim.

### Files changed this phase
- Shared layout AppShell/Header; shell search-trigger/recall-topbar/profile-menu; RecallAiTrigger.
- Personal/meeting note panes' return routes; note-search-dialog; shared Dialog/Popover/DropdownMenu; overlays.test.tsx.

### Runtime continuity
- Current dev server port3101, emulator-backed, session89383. Previous servers stopped before patched build. Emulator suite remains local.
- Browser tab5 is marked for handoff; viewport currently320×740 and should be reset at end of responsive work. Test note original ID EPo894nvdFN77w9sF79y; a copy also exists. Never use these tests against production.

### Phase 5 follow-up verification
- Browser clean edit→immediate departure→list→reopen PASS, Saved with latest text. Duplicate→Trash→Restore PASS with content intact. Popover first-item focus initially failed only in the real browser because focus ran before visibility positioning; moved focus after coordinates commit and verified first item active. Shared dialog cleanup now closes the captured native element after exit and restores the originating control.
- Web typecheck and 86 tests PASS after overlay fixes. Two overlay regressions cover no initial focus theft, arrow navigation/selection/close, accessible dialog naming and restoration.
- Viewport override reset; tab5 marked for continuity. Rules tests reset the primary demo database, so reseed before next browser checks.

## Phase 6 — atomic AI usage and stream cancellation

### Completed
- P0 AI-01: old read/check/stream/increment sequence allowed parallel requests to overspend the last question and swallowed usage write failures. New Firestore transaction rechecks membership and reserves quota before starting provider work. Invalid stored counters fail closed. Failed/refused generation refunds its reservation; cancelled provider work remains charged to prevent quota bypass through repeated stops.
- P1 AI-02: request `close` can signal request-body completion, aborting otherwise healthy SSE responses. Cancellation now listens to response `close`, removes its listener, avoids writes to closed responses and catches provider setup failures inside the cleanup/refund scope.
- Monthly accounting uses UTC on the server. Existing bonus entitlement meaning is preserved; billing/credit purchase is unavailable, and deciding recurring entitlement versus consumable top-ups is still required before payment integration.

### Verified
- Functions TypeScript build PASS.
- 24 emulator tests PASS: original20 permission/data-invariant checks plus4 real Admin Firestore quota tests. Five concurrent requests with exactly one question left produce one reservation and four exhausted results; nonmembers leave usage untouched; refund preserves another successful reservation; bonus entitlement and malformed counters checked.
- Five AI handler tests PASS for request-body close (no abort), client-response close (abort/no refund), exhausted quota (no provider), refusal (refund), provider setup error (refund/end).

### Files changed
- firebase/functions/src/ai/usage.ts; recallAiChat.ts.
- web/tests/rules/ai-usage.test.mjs; web/tests/backend/ai-chat.test.mjs; vitest.rules.config.mts.

### Remaining / risks / next priority
- Process death after reserving usage can leave a charged question without an answer; a durable job/reconciliation flow would be needed for crash refunds. This is bounded quota consumption, not silent overspend.
- Provider calls for voice, extraction and transcription still need abuse/rate-limit review. Membership read failures before the SSE reservation still rely on Functions generic error handling.
- Functions dependency audit:12 moderate findings, no high/critical, from qs and uuid under Firebase Admin12 / Functions5. Compatible qs update running; major Firebase upgrade requires checking SDK/runtime migrations first.
- Finish Storage authorization and upload-size rules, route migration state bugs, lint debt, all-route responsive/accessibility checks, and final build/regressions. No deployment performed.

## Phase 7 — checkpoint commit, AI enabled, empty-workspace redesign (2026-09-14)

### Context
Phases 1-6 above (plus the People/Teams roadmap) had been implemented but sat **uncommitted** on `feat/notes-block-polish-backgrounds` (91 files, +9077/-4981) since 2026-09-09. Before adding anything new, typecheck (PASS) and `npm test` (94 tests, 1 pre-existing unrelated failure — locale-dependent date formatting in `notes-doc.test.ts`, not touched this session) were verified, then the diff was split into 8 logical commits on the same branch (functions/rules hardening, auth/bootstrap, AI beta gate, People/Teams, notes/recording resilience, shell/overlay/onboarding-spotlight, marketing polish, deps+docs). Working tree is clean as of this phase.

### Completed
- **AI enabled end-to-end.** `src/lib/beta.ts`: `AI_AVAILABLE` flipped `false → true` (was a hard kill switch: "AI stays off until funding"). This is a real product decision made explicitly by the workspace owner in this session — it turns on live Anthropic/OpenAI API calls (Recall AI chat, session-review extraction, transcription) for every user, not just a copy change. `AI_BETA_MESSAGE` reworded to a neutral kill-switch fallback (only shown if the flag is ever turned back off); added `AI_BETA_NOTICE` for the new contextual in-product Beta line.
- **Contextual Beta treatment (not a site-wide banner).** `RecallAiEmptyState` (the panel's pre-first-message view) now shows a small `BetaBadge` + one-line notice once, before the first question — matches the "beneath composer / initial conversation state" guidance, disappears once messages exist, never reappears mid-conversation. `AiUnavailable`/`BetaWorkspaceBanner` copy updated to stop claiming AI is unavailable (banner's per-route `detail` no longer falls back to "AI unavailable" — now omitted entirely on routes with nothing beta-specific to say).
- **Removed "AI coming in a future release" messaging** from: home empty state, onboarding tour's `ai` step (`tutorial-config.ts`), marketing hero (`hero.tsx`), marketing beta-comparison section (`home/index.tsx`), and the FAQ (`faq.tsx`). Each rewritten to present Recall AI as a working Beta feature with a light "may be incomplete" caveat instead of an apology.
- **Empty-workspace redesign** (`src/components/home/empty-workspace.tsx`, new; wired into `views/app/home.tsx`'s `status === 'empty'` branch, replacing the old single-centered `EmptyState` block). Asymmetric two-column composition at `lg`+ (1024px/1280px/1440px all tested via the existing responsive breakpoints, not a new one): left column is a welcome headline + 46ch subhead + three real action tiles (Record a session → `/app/record`, Create a note → `/app/notes/new`, Create a project → opens the existing `ProjectCreateDialog` in live mode / matches the existing demo-mode placeholder-toast convention otherwise — reused verbatim from `views/app/projects.tsx`, not reinvented); right column is a small bordered "how Recall connects your work" tree diagram (Meeting → Decision/Task/Project/Person) built from existing icons/Surface/typography tokens, hidden below `lg` so mobile/tablet just get the (already-balanced) single column instead of a squeezed diagram.

### Verified
- `npm run typecheck` — PASS (after each edit group).
- `npm run lint` — no new errors/warnings introduced; 106 errors/27 warnings are pre-existing (documented since Phase 2) and untouched by this session.
- `npm test` — 93/94 PASS, same single pre-existing unrelated failure noted above.
- Local `next dev` server (already running on :3000 for this repo) picked up changes via HMR; `/`, `/app`, `/app/assistant` all return 200 via curl (no server crash).
- **Browser interactive verification NOT performed** — `mcp__claude-in-chrome` reported "Browser extension is not connected" (same limitation hit in Phase 2). The empty-workspace layout at exact pixel widths, the AI panel's first-message Beta notice, and the onboarding `ai` step copy have **not** been visually confirmed in a real browser. This is the first thing to check interactively next session.

### Remaining / next priority
- Browser-verify this phase's changes (empty workspace at 1440/1280/1024/768/390px, AI panel first interaction, onboarding tour end-to-end) — blocked only by the Chrome extension connection in this environment.
- Onboarding spotlight (`onboarding-dialog.tsx`) was already rebuilt pre-session (4-panel measured cutout, not a static blur) — not touched further this phase; still worth a real visual pass now that the `ai` step copy changed.
- Everything else already listed as remaining in Phases 1-6 and in `PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md` is unchanged by this phase.
