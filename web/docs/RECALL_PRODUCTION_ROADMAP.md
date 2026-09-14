# Recall production roadmap — status index

Last updated: 2026-09-14. This file is a **status matrix**, not the detailed log. The detailed,
continuously-updated work logs (what was audited, what was fixed, exact verification commands run)
live at the repo root:

- `PRODUCTION_READINESS_ROADMAP.md` — auth, bootstrap, security rules, AI quota, notes/recording
  resilience, accessibility/responsive shell. Phases 1-7.
- `PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md` — People/Teams/Projects membership, invitations. Phases 1-2.

Read those for the "why" and the exact file list. This file exists so a new session can see the
whole product surface at a glance before diving into either log.

## Status matrix

| System | Status | Detail |
|---|---|---|
| Auth (Google sign-in, redirects, session persistence) | **DONE** | Deterministic login/onboarding routing, stale-token guard. See PRODUCTION_READINESS Phase 2. |
| Workspace bootstrap | **DONE** | Single create-only transaction across workspace/member/user docs. Phase 2. |
| Firestore security rules | **DONE** (for shipped collections) | Owner binding, entitlement-field protection, document-ID interpolation validation. Phase 1/2/4/7. |
| Onboarding tour | **DONE**, needs browser QA | 5-step tour, 4-panel measured spotlight (tracks real target `getBoundingClientRect`, not a static blur rectangle) in `onboarding-dialog.tsx`. Copy updated Phase 7 now that AI is live. Not yet visually confirmed in a real browser this session (Chrome extension unavailable). |
| First-run / empty workspace | **DONE**, needs browser QA | `components/home/empty-workspace.tsx` — welcome headline + 3 real action tiles + "how Recall connects your work" mini diagram, asymmetric two-column at `lg`+, single column below. Replaces the old flat centered `EmptyState`. Phase 7. |
| Recall AI (chat, session-review extraction, transcription) | **DONE**, needs browser QA | `AI_AVAILABLE = true` as of Phase 7 — real Anthropic/OpenAI calls are live for every user. Contextual Beta notice shown once in the AI panel's empty state; no more "coming in a future release" copy anywhere in the product. Atomic quota reservation/refund already shipped (Phase 6). |
| Projects (CRUD, detail, sessions/tasks linkage) | **DONE** | Live Firestore-backed, wired since the pre-Phase-1 Projects effort (see stale `[[projects-feature-architecture]]` memory — architecture confirmed unchanged post-Next.js-cutover). |
| Project membership (people/teams on a project) | **DONE** | `projects/{id}/members` subcollection, picker dialog. PEOPLE_TEAMS Phase 2. |
| People / Teams (live entities, not demo-only) | **DONE** | `people/{id}`, `teams/{id}`, `teams/{id}/members`. Simplified "Add person" flow (Add to workspace vs Save as contact). PEOPLE_TEAMS Phase 1-2. |
| Team/Project empty states | **DONE** | Real "Add your first member" / "Add people or teams" empty states, not a dead list. PEOPLE_TEAMS Phase 2. |
| Invitations | **PARTIAL** | Create/revoke/accept transaction shipped (`acceptInvite`). Email delivery is log-only (no provider). **Workspace switcher does not exist** — an invited user who accepts has no UI path to browse the workspace they joined. This is the top blocker for invitations being genuinely usable end-to-end. |
| Session participants / task assignees | **NOT STARTED** | Still free-text strings, not linked to `people/{id}`. Documented seam, not faked. |
| Notes (block editor, autosave, page backgrounds) | **DONE** | Notion-style block editor, durable per-note/author autosave with retry, page background styles. Pre-dates this session (see `[[notes-workspace-redesign]]` memory, itself pre-Next.js-cutover but confirmed still accurate). |
| Recording (start/stop/permission/crash recovery) | **DONE** | Dedup'd start/stop, late-permission handling, crash-safe end-recording (retains blob + retry/download instead of discarding on save failure). PRODUCTION_READINESS Phase 3. |
| Accessibility (focus, dialogs, mobile shell) | **DONE** (for overlays/shell audited so far) | Popover/menu focus-steal fixed, dialogs viewport-bounded, 320px mobile shell no longer overflows. Phase 5/7. Not a full WCAG audit — scoped to what was touched. |
| Billing / entitlements | **NOT STARTED** | No payment provider. Explicitly not gated behind anything yet — correct, since there's nothing to gate. |
| Notifications | **NOT STARTED** | Firestore rule shape exists; no producer writes to it anywhere. |
| Search (people/teams) | **NOT STARTED** | Sessions/tasks/projects are indexed; people/teams are not. |
| Lint | **NEEDS POLISH** | 106 errors / 27 warnings, pre-existing since Phase 2, not introduced by recent sessions. Mostly `react-hooks/set-state-in-effect` and Next.js `<a>`/`<img>` migration rules. Tracked, not hidden. |
| Test suite | **NEEDS POLISH** | 93/94 unit tests pass. One pre-existing, unrelated, locale-dependent date-formatting failure in `notes-doc.test.ts` (environment `Intl` locale produces `"23 February 2027"` vs the test's hardcoded `"February 23, 2027"`). Firestore rules test suite (27 tests) requires a local emulator + JDK 21, not run this session. |
| Browser/interactive QA | **NEEDS TESTING** | The Chrome automation tool was unavailable all session (`claude-in-chrome` extension not connected). Everything above marked "needs browser QA" is verified by typecheck/lint/unit-test/curl-200 only, not by actually looking at the rendered page. |

## What changed this session (2026-09-14)

1. Committed 5 days of uncommitted work (91 files) into 8 logical commits on `feat/notes-block-polish-backgrounds` — see PRODUCTION_READINESS Phase 7 for the exact split.
2. Turned Recall AI on (`AI_AVAILABLE = true`) per explicit product decision from the workspace owner — this has real API-cost implications.
3. Replaced every "AI features are coming in a future release" string in the product (home empty state, onboarding, marketing hero/comparison/FAQ) with confident Beta framing, plus one new contextual Beta notice in the AI panel itself.
4. Redesigned the first-run empty workspace from a single centered block into a balanced, asymmetric composition with three real actions and a small product-connection visualization.

## Recommended next session

1. Get the Chrome extension connected and browser-verify everything marked "needs browser QA" above — this is the single biggest gap right now, not missing features.
2. Workspace switcher (`WorkspaceProvider`) — unblocks invitations actually being usable. See PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md "Important limitation discovered."
3. Session participant picker + task assignee — links Sessions/Tasks to real `people/{id}` records instead of free-text strings (PEOPLE_TEAMS Phase 1, item 2-3 in "Explicitly NOT done").
4. Lint debt (106 errors) — mechanical, not architectural; safe to batch-fix.
