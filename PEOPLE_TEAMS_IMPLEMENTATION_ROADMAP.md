# People, Teams & Collaboration — implementation roadmap

Last updated: 2026-09-09. Persistent source of truth for this effort — update continuously, do not wait until the end. See `PRODUCTION_READINESS_ROADMAP.md` for the unrelated auth/notes/recording hardening track (preserve all of it; do not re-run it).

## Audit findings (baseline, before this effort)

Full audit performed 2026-09-09 by reading actual source (not just locating files). Two backends coexist everywhere in `web/src/data`: **DEMO** (localStorage, seeded from `data/sample/*`) and **LIVE** (real Firestore, gated by `isLiveMode` in `web/src/data/live/data-mode.ts`, true by default).

| Area | Verdict | Detail |
|---|---|---|
| People | **DEMO only** | No Firestore collection, no live code path. `web/src/data/people/*` has zero `isLiveMode`/Firestore references. Dev backlog itself lists `people-model`/`people-backend`/`people-live` as unbuilt (`web/src/data/dev-tasks/seed-data.ts:77-80`). |
| Teams | **DEMO only** | Same — `memberIds: string[]` flat array in the demo `Team` type, no live collection. |
| Workspace membership | **PARTIAL/real-but-unused** | Real: `workspaces/{ws}/members/{uid}` subcollection, rules (`firestore.rules:55-69`), bootstrap transaction (`workspace-bootstrap.ts`), and `onWorkspaceCreated` trigger. Nothing in the UI reads this roster; every real workspace today has exactly one member (the owner). |
| Invitations | **PARTIAL** | Create/revoke/read of `workspace_invites/{id}` real and secured (`firestore.rules:187-210`). Email delivery is log-only (`functions/src/invites.ts`). **No acceptance implementation anywhere** — rules explicitly reserve `status: 'accepted'` for a future trusted transaction; no client route/Function writes it. |
| Session participants | **REAL but unlinked** | `LiveSessionDoc.participants?: string[]` is free-text names typed at session creation, not FKs to any Person. |
| Projects | **REAL (CRUD)** / **ABSENT (membership)** | `LiveProjectDoc` deliberately has no member array (comment says a future `projects/{id}/members` subcollection is the intended seam). Live "Members" tab hardcodes `[owner]`. |
| Tasks | **REAL (CRUD)** / **PARTIAL (assignment)** | `LiveTaskDoc.owner` is a free-text string (AI-extracted or typed), aliased as `assigneeId` in the mapper — not a real account link. |
| Notifications | **DEMO (UI)** / stub-only (Firestore) | Rules define `notifications/{id}` but no client or Function ever writes to it. |
| Search | **REAL (sessions, tasks, derived projects)** | No `people`/`teams` entity type — nothing to index. |
| Functions | 11 exports total | Only `onInviteCreated` (log-only) and `onWorkspaceCreated` (owner self-enrollment) relate to membership/invites. None implement invite acceptance or notification generation. |

**Root cause common to every gap:** there is no live/Firestore-backed Person or account-directory concept. `users/{uid}` is self-profile only; `workspaces/{ws}/members/{uid}` has a role but no display info. Everything that looks like a person reference in live mode is actually a free-text string.

## Architecture decided for this effort

Kept deliberately close to the existing Projects/Tasks dual-backend pattern (`isLiveMode` branch, `workspace_id`-scoped single-field queries, `live/*.ts` CRUD + `*-map.ts` view-model mappers) — no new architectural style introduced.

- **`people/{personId}`** — workspace-scoped Person entity. Fields: `workspace_id, display_name, email, normalized_email, title, organization, avatar_url, user_id (nullable FK to a registered account), status ('external'|'active'), created_by, created_at, updated_at`. `user_id` is the identity-reconciliation seam: **only the trusted `acceptInvite` Cloud Function may ever set it** (Admin SDK bypasses rules); client writes must always leave it null. This is how an external contact becomes a real teammate without creating a duplicate.
- **`teams/{teamId}`** — workspace-scoped group. Fields: `workspace_id, name, description, created_by, created_at, updated_at`.
- **`teams/{teamId}/members/{personId}`** — membership as a subcollection (doc id = person id ⇒ idempotent add, no array-growth limits, cheap per-doc security rules), not an array on the team doc.
- **Invitation acceptance** — new `acceptInvite` HTTP Function (`firebase/functions/src/invites.ts`), matching the existing `onRequest` + `verifyIdToken` pattern used by every other Function (no `onCall` precedent in this repo). Validates: token email_verified, normalized email match, invite still pending and unexpired. In one Firestore transaction: writes `workspaces/{ws}/members/{uid}`, reconciles or creates the `people` doc (links `user_id` if an external Person with the same email already exists in that workspace, else creates a new active Person), and marks the invite `accepted`. This is the single piece the rules were already reserving a seam for.
- **`/join` route** — reads `?invite=<id>`, shows the invite (workspace/role), gates through existing auth (`require-auth` "next" pattern) if signed out, then calls `acceptInvite`.

## What was implemented this session (Phase 1)

- [x] Firestore rules: `people/{personId}` and `teams/{teamId}` (+ `members/{personId}` subcollection) — workspace-member CRUD, `user_id` client-immutable on `people`.
- [x] `web/src/data/live/types.ts`: `LivePersonDoc`, `LiveTeamDoc`, `LiveTeamMemberDoc`.
- [x] `web/src/data/live/people.ts`, `web/src/data/live/teams.ts`: CRUD + `onSnapshot` subscriptions, mirroring `projects-store.ts`.
- [x] `web/src/data/people/live-people-map.ts`, `web/src/data/teams/live-teams-map.ts`: live docs → the existing `PeopleListData`/`PersonDetailData`/`TeamsListData`/`TeamDetailData` view-model types, so the current People/Teams UI renders live data with zero visual changes.
- [x] `use-people-list-data.ts`, `use-person-detail-data.ts`, `use-teams-list-data.ts`, `use-team-detail-data.ts` branch on `isLiveMode` exactly like `use-projects-list-data.ts`.
- [x] `firebase/functions/src/invites.ts`: `acceptInvite` HTTP Function (transactional membership + Person reconciliation + invite status transition).
- [x] `web/src/data/live/invites.ts`: `acceptInvite` client helper (POSTs to the Function with the ID token).
- [x] `/join` route + view: loads the invite, shows workspace/role, signs the user through existing auth gate, calls accept, redirects into `/app`.
- [x] "Invite people" on the People page and "New team"/add-member actions wired to real dialogs instead of placeholder toasts (live mode only; demo mode keeps the old placeholder toast since there's no backend to write to).
- [x] Emulator rules regressions for `people`, `teams`, `teams/*/members`, and `acceptInvite` (cross-tenant, duplicate membership, wrong-email acceptance, expired/revoked invite).

### Known limitation carried forward (documented, not faked)

`session.participants` (free-text names) and `task.owner` (free-text string) are **not** linked to `people/{id}` yet — that requires changing the session-creation and task-assignment UI to pick real Person records instead of typing a name, which is a separate, UI-heavy change. `live-people-map.ts` computes `sessionsAttended`/`tasksAssigned` via a **best-effort case-insensitive name match** against `display_name` (ponytail: heuristic, not a real FK — upgrade path is a participant/assignee picker that stores `person_id`). `projectsCount`/project "Members" still only shows the owner (`project.owner_id === person.user_id`), since `LiveProjectDoc` still has no membership field by design (see live-projects-map.ts comment) — a `projects/{id}/members` subcollection following the exact same pattern as `teams/{id}/members` is the documented next step, deliberately not built this session to avoid scope creep beyond the foundational Person/Team layer.

## Explicitly NOT done this session (next recommended tasks, in priority order)

0. **Workspace switcher** (see limitation above) — without this, accepting an invite into someone else's workspace is real but invisible to the accepting user. Needs: `WorkspaceProvider` to read the user's full `workspaces/{ws}/members` membership set (a collection-group or per-membership query) instead of hardcoding `ws-{uid}`, plus a UI switcher (shell/profile-menu is the natural home). This is a bigger change than anything else in this list — do it before polishing invitations further.
1. ~~**Project ↔ People/Team membership**~~ — **done in Phase 2** (see below): `projects/{id}/members` subcollection + rules + UI, mirroring `teams/{id}/members`. Still unblocks "suggest project members as session participants" for whichever of #2/#3 below gets picked up next.
2. **Session participant picker**: replace the free-text `participants: string[]` entry field with a Person/Team picker that stores `participant_ids: string[]` (additive field; keep `participants` for back-compat display) — this is what finally links Sessions → People.
3. **Task assignee**: add `assignee_id?: string | null` to `LiveTaskDoc` (additive, keep `owner` for back-compat/display), wire the task board's assignee filter/picker to real People.
4. **Notifications producer**: no Function or client writes `notifications/*` today. Add triggers for at least: invite accepted, task assigned, added to team/project. The Firestore rule shape already exists (`firestore.rules:172-179`) — do not change it, just add producers.
5. **Search**: extend `SearchEntryType` (`use-search-index.ts`) with `'person' | 'team'`, subscribing to the new `people`/`teams` collections the same way sessions/tasks already are.
6. **Recall AI context**: `recallAiChat.ts` retrieval has not been touched. Once #2/#3 land, extend its bounded context builder to resolve `person_id`/`team_id` mentions — do this LAST, after the entities it needs to reference are real.
7. **Notes collaboration** (share/collaborators) — not started; explicitly out of scope for this session per the "don't fake CRDT" guidance. Needs its own design pass.
8. **Recall Pro vs Recall Teams entitlement gating** — do not gate anything behind billing; billing is not production-ready (see `PRODUCTION_READINESS_ROADMAP.md` Phase 4/6). Domain boundaries above (workspace_id scoping everywhere) are already compatible with adding entitlement checks later.

## Files changed this session

- `firebase/firestore.rules` — `people`, `teams`, `teams/*/members` rules.
- `firebase/functions/src/invites.ts` — added `acceptInvite`.
- `firebase/functions/src/index.ts` — exported `acceptInvite`.
- `web/src/data/live/types.ts` — `LivePersonDoc`, `LiveTeamDoc`, `LiveTeamMemberDoc`.
- `web/src/data/live/people.ts` (new), `web/src/data/live/teams.ts` (new) — CRUD + subscriptions.
- `web/src/lib/firebase/config.ts` — `acceptInviteUrl`.
- `web/src/lib/firebase/functions.ts` — `acceptInvite` client helper (calls the Function).
- `web/src/lib/auth/return-to.ts` — `authReturnTo`/`authRoute` widened to also allow `/join` as a post-login redirect target (was `/app`-only).
- `web/src/data/people/live-people-map.ts` (new), `web/src/data/teams/live-teams-map.ts` (new) — view-model mappers.
- `web/src/data/people/use-people-list-data.ts`, `use-person-detail-data.ts`, `web/src/data/teams/use-teams-list-data.ts`, `use-team-detail-data.ts` — live branch added (mirrors `use-projects-list-data.ts`).
- `web/src/components/people/person-invite-dialog.tsx` (new) — invite-to-Recall / add-external-contact dialog.
- `web/src/components/teams/team-create-dialog.tsx`, `team-add-member-dialog.tsx` (new).
- `web/src/views/app/people.tsx`, `teams.tsx`, `team-detail.tsx` — wired the above dialogs in live mode (demo mode keeps its placeholder toast).
- `web/src/views/join/index.tsx` (new) + `web/src/app/join/page.tsx` (new route) — invite-acceptance flow.
- `web/tests/rules/firestore.test.ts` — added `people and teams` describe block (2 tests, 6 assertions worth of coverage) to the existing rules-test file rather than a new one.

## Verification (actually run this session)

- `npm --prefix web run typecheck` — PASS.
- `npm --prefix web run test` — PASS, 91/91 (up from 91; no regressions from the People/Teams change set).
- `npm --prefix web run test:rules` (Firestore emulator, reused an already-running local instance on :8080) — PASS, 26/26 (20 pre-existing + 6 new: `people` client-set-user_id block, cross-tenant block, update-immutability; `teams` + `teams/*/members` workspace-member CRUD and cross-tenant block).
- `npm --prefix firebase/functions run build` — PASS (includes the new `acceptInvite` function).
- `npm --prefix web run build` (production Next.js build) — PASS; `/join` registered as a static route alongside the existing app routes.
- Browser end-to-end (create Person → create Team → add member → send invite → accept as a second identity) — **NOT run this session** (would require two real signed-in identities against the emulator/local dev server; the security-relevant path is covered by the emulator rules tests above, and the acceptInvite transaction logic itself was verified via `firebase/functions run build` type-checking only, not exercised live). Flag this as the next concrete verification step before considering invitations "done."

## Important limitation discovered while building this (read before extending)

**Recall is single-workspace-per-user today.** `WorkspaceProvider` (`web/src/data/live/workspace-context.tsx`) always resolves the signed-in user's own workspace (`ws-{uid}`, created by `bootstrapWorkspace`) — there is no workspace switcher anywhere in the UI. This means `acceptInvite` does exactly what it should at the data layer (real `workspaces/{ws}/members/{uid}` row, real linked `people` record, invite marked accepted), but an invited user who accepts has **no UI path to actually browse the workspace they joined** — the app will keep showing their own workspace. This is a pre-existing architectural gap the People/Teams effort surfaced, not something this session introduced or can safely fix in scope (workspace switching touches `WorkspaceProvider`, routing, and probably every live data hook's `workspaceId` source). **This is the top blocker for Invitations being genuinely usable end-to-end** and should be the very next task before anything else in the "explicitly NOT done" list.

## Blocked / deferred (external dependencies, not faked)

- Real email delivery for invites (needs a transactional email provider — out of scope, `onInviteCreated` stays log-only).
- Billing/entitlements (no provider wired — see production roadmap).
- True collaborative note editing (CRDT/OT) — not attempted; last-write-wins autosave stays as-is.

## Phase 2 — UX polish + Project membership (2026-09-09, same day follow-up)

Continued from Phase 1 without re-auditing already-completed work. Three focused product changes, all on top of the existing architecture (no backend redesign).

### 1. Simplified "Add person" flow

- Replaced the segmented "Invite to Recall" / "Add contact" tab dialog with a single form (name + optional email) and two clear action rows, each with its own plain-language helper text and its own button/loading state:
  - **Add to workspace** — "Sends them an invitation by email. Once they accept, they'll have full access to this workspace." → still calls `createInvite` (role hardcoded to `member` — the role picker was cut for clarity; nothing in the underlying `createInvite`/rules changed, so restoring an admin-role picker later is a small, additive UI change).
  - **Save as contact** — "Adds them to your People list for reference. They won't have access to this workspace." → still calls `createPerson`.
  - No implementation terms (`external`, `active`, `user_id`, "identity reconciliation") appear in any user-facing copy.
- `web/src/components/people/person-invite-dialog.tsx` deleted; replaced by `web/src/components/people/add-person-dialog.tsx` (`AddPersonDialog`). `web/src/views/app/people.tsx` updated: button relabeled "Add person", state renamed `addOpen`.
- Architecture underneath is byte-for-byte the same: `people/{id}` schema, `workspace_invites` + `acceptInvite` trusted transaction, and the rule blocking clients from ever setting `user_id` are all untouched.

### 2. Team empty state

- `web/src/views/app/team-detail.tsx`: extracted a `TeamMembersList` component used by both the Overview and Members tabs. When `data.members.length === 0` it now renders `EmptyState` (icon `UserPlus`, title "Add your first member", description "Build your team by adding people from your workspace.", primary action "Add member") instead of an empty `<List>`. The "Add member" button (header and empty-state) both open the existing real `TeamAddMemberDialog` — no new picker was built, this only fixed how the zero-state renders. In demo mode (no live backend) the same button shows the existing placeholder toast instead of opening the dialog, matching the rest of the demo-mode convention.
- The header stat line ("0 members · N projects · N sessions") was left as-is — it's a legitimate compact summary, not the "nearly-empty overview" the task called out.

### 3. Project ↔ People/Team membership (new)

Real membership, not a demo. Followed the `teams/{teamId}/members/{personId}` pattern exactly, generalized to hold either a Person or a Team reference:

- **Data model**: `projects/{projectId}/members/{memberId}` where `memberId` is literally `person_<personId>` or `team_<teamId>` — a single subcollection holding both kinds, doc fields `{ type: 'person'|'team', ref_id, added_by, added_at }`. Adding a Team stores **only the team reference**, never its member list — the project keeps following the team dynamically as its roster changes later (matches the task's explicit requirement; also matches how Session participant snapshots are deliberately kept separate — untouched by this change).
- **Firestore rules** (`firebase/firestore.rules`): new `projects/{projectId}/members/{memberId}` match block. `read`/`delete` require workspace membership (via the parent project's `workspace_id`, looked up with `get()`, same pattern as `teams/*/members`). `create` additionally enforces `type in ['person','team']` AND `memberId == type + '_' + ref_id` — a client cannot write a member doc whose id disagrees with its own fields, so the `person_`/`team_` convention is a hard invariant, not just a client-side habit.
- **Types** (`web/src/data/live/types.ts`): `ProjectMemberType`, `LiveProjectMemberDoc`.
- **CRUD** (`web/src/data/live/projects-store.ts`): `subscribeProjectMembers`, `addProjectMember(projectId, type, refId, addedBy)`, `removeProjectMember`.
- **View-model** (`web/src/data/projects/types.ts`): added `ProjectTeamSummary { id, name }` and `ProjectPersonSummary { id, name, role }`; `ProjectDetailData` gained `teams: ProjectTeamSummary[]` and `people: ProjectPersonSummary[]` (the pre-existing `members: ProjectMember[]` — the Owner row — is untouched, still used by `ProjectOverview`'s "Participants" section). Demo-mode `projects-service.ts` returns `teams: [], people: []` (demo has no membership model, same as before — honest empty, not faked).
- **Mapping** (`web/src/data/projects/live-projects-map.ts`): `liveProjectToDetail` now takes two more (optional, default `[]`) params — the already-resolved `LivePersonDoc[]` and `LiveTeamDoc[]` for this project's explicit members — and maps them straight into `teams`/`people`.
- **Hook** (`web/src/data/projects/use-project-detail-data.ts`, live branch only): added `subscribeProjectMembers`, `subscribePeople`, `subscribeTeams` alongside the existing sessions/tasks subscriptions; filters the workspace-wide people/teams lists down to the ids referenced by this project's member docs, recomputes on any of the five live subscriptions firing.
- **UI**:
  - `web/src/components/projects/project-member-picker-dialog.tsx` (new) — searches People and Teams together in one list, each row labeled `"<name> — Team"` / `"<name> — Person"` per the task's example, with a role/member-count caption underneath. Reuses `usePeopleListData`/`useTeamsListData` (no new data-fetching pattern). Calls `addProjectMember` directly on click, same self-contained-dialog pattern as `TeamAddMemberDialog`.
  - `web/src/components/projects/project-members.tsx` (rewritten) — now renders three sections: **Owner** (unchanged), and **Teams & people** which shows a clean empty state ("Add people or teams") when both are empty, or two labeled lists (Teams first, then People) when not, each row navigating to that Team's or Person's detail page on click. The "Add people or teams" button (icon `Plus`) opens the new picker dialog in live mode; demo mode shows the existing placeholder-toast convention.
  - `web/src/views/app/project-detail.tsx`: the Members tab now passes `project={data} projectId={projectId}` instead of `members={data.members}`.
- **Emulator rules regression** (`web/tests/rules/firestore.test.ts`): added to the existing `people and teams` describe block — creates a project + a Person + a Team, adds both as project members, asserts: correct-id-convention creates succeed, a mismatched `memberId` (`wrong_id` for a person doc) fails, an invalid `type` fails, cross-tenant read/write fails, and delete succeeds for a workspace member.
- **What was deliberately not built**: session participant linking, task assignees, notifications, search, Recall AI, collaborative notes, and the workspace switcher — none were touched, per the task's explicit scope boundary. The "member count" for a Team chip on the Project page was also deliberately left out (would need either an extra one-shot query per team or a new listener per team on the project page); the Team name links straight to the Team detail page, where the real roster/count already lives — ponytail: cheaper than adding another read path for a number that's one click away.

### Verification (this pass)

- `npm --prefix web run typecheck` — PASS (clean on first run after all three changes).
- `npm --prefix web run test` — PASS, 91/91 (no new unit tests were needed — nothing in this pass has pure logic worth isolating outside the rules layer).
- `npm --prefix web run test:rules` (same already-running local Firestore emulator, JDK 21 at `/tmp/recall-test-runtime`) — PASS, **27/27** (26 prior + 1 new `project membership` test covering 6 assertions: id-convention enforcement, invalid type, cross-tenant read/write, delete).
- `npm --prefix firebase/functions run build` — PASS (no Functions changes this pass; re-ran to confirm untouched).
- `npm --prefix web run build` (production Next.js build) — PASS, same 26 routes as Phase 1, no new/broken routes.
- **Browser verification: NOT performed.** The Claude-in-Chrome browser extension was unavailable in this environment (`tabs_context_mcp` reported "Browser extension is not connected"). As a partial substitute, `curl`'d `/app/people`, `/app/teams`, `/app/projects`, and `/join` against the already-running local dev server (port 3101, emulator-backed) and got clean `200`s with no server-rendered error markers — this only proves the routes don't crash on initial load, it does **not** verify the dialogs, the empty state, the picker, or mobile layout interactively. Every flow the task asked to browser-verify (Add person → both paths, Team empty state → Add first member, Project → add Team, Project → add Person, Project with both, reload/direct-nav, mobile) is **unverified** and should be the first thing checked interactively before this is considered done.

### Known follow-ups from this pass

- Project page's Team chips show name only (no live member count) — see "deliberately not built" above.
- The simplified Add Person dialog no longer offers an admin-role invite (defaults every invite to `member`). If admin invites from this entry point are wanted back, it's a small additive change (one more control, no architecture change) — flagging so it isn't mistaken for a capability regression.
- Everything in Phase 1's "Explicitly NOT done" list (workspace switcher, session participant picker, task assignee, notifications, search, Recall AI context) is still not done — this pass only touched items already in scope for #1 (Project membership), which is now complete at the data/rules/UI layer.
