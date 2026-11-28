# Onboarding Architecture

How a new user goes from nothing to a real, owned workspace, and how an unfinished sign-up resumes.
Companion docs: [AUTHENTICATION.md](AUTHENTICATION.md) (providers, guards, 2FA) and
[FIRESTORE_SCHEMA.md](FIRESTORE_SCHEMA.md) (collections/fields).

## The flow

Two screens, then the app:

```
Create account  →  Welcome  →  /app
   screen 1        screen 2
```

| Screen | What it asks | Persists to |
|---|---|---|
| 1. Create account | Google, **or** email + password. No name, no confirm-password, no consent checkbox (a "By continuing…" note links the terms). | Firebase Auth |
| 2. Welcome | Your name (prefilled from Google), and "Just me" or "With my team". Team adds a workspace name. | `users/{uid}` name fields + Firebase display name; `workspaces/{ws}.plan` (`pro` / `teams`) and `name` |

Everything else is either detected or lives in Settings:

- **Regional** (language, country, time zone, date/time format) is detected from the browser on
  finish and saved quietly to `users/{uid}`; see *Regional detection* below.
- **Two-factor and email verification** live in Settings → Account → Security
  (`components/settings/security-section.tsx`).
- **Use cases, workspace type, team size, industry** are no longer asked: nothing in the app read them.
- **Invitations** are not part of sign-up; see *Invitations* below.

A plan picked on /plans carries through: "Start free trial" links to `/onboarding?plan=pro|teams`,
which pre-selects the answer on screen 2.

## Which screen shows

`OnboardingPage` (`web/src/views/onboarding/index.tsx`) is driven by the auth state, not by a step
counter:

- signed out → screen 1;
- signed in, onboarding not completed → `beginOnboarding()` (ensures the workspace + profile, flags
  `in_progress`), then screen 2. This is also how an unfinished sign-up resumes after a reload;
- onboarding completed → `/app`.

After creating the account, screen 1 keeps its busy button until the auth state has the new user and
screen 2 is ready, so there's no flash between them. Login uses the same rule (see `views/login`).

**Finish** calls `updatePersonalInfo()` (Firebase display name + `users/{uid}` name fields), then
`completeOnboarding()` — `onboarding_status: 'completed'`, `onboarding_completed: true` on the profile
and workspace, `onboarding_step: 2`, `tutorial_completed: false` so the product tour shows once — and
navigates to `/app`. `RequireOnboarded` then admits the user.

Passwords are never part of saved state — see [AUTHENTICATION.md](AUTHENTICATION.md).

## Workspace creation — one source of truth, no duplicates

The workspace id is **deterministic**: `ws-<uid>` (`workspaceIdForUser`). Because both onboarding and
the `/app` fallback resolve to the *same* document id, a workspace can never be duplicated across
refreshes, tabs, or the two code paths.

- **Onboarding is the source of truth** for the workspace's name and plan and for completion
  (`onboarding_completed`) (`data/live/onboarding.ts`).
- **`ensureWorkspace(user)`** (`data/live/workspace-bootstrap.ts`) is the idempotent **fallback**: it
  creates `ws-<uid>` + the owner membership + a minimal `users/{uid}` profile **only if missing**, and
  never overwrites onboarding-provided values. It runs on `/app` entry (`WorkspaceProvider`) as
  recovery for legacy/edge users. `bootstrapWorkspace` is kept as a deprecated alias.

The user is always written as the workspace **owner** (member doc `role: 'owner'`; the client
self-enroll rule + the `onWorkspaceCreated` trigger are belt-and-suspenders).

## Regional detection

`web/src/views/onboarding/regional.ts` (pure), run once on finish:

- **Language** — mapped from the browser locale to one of the **four** supported codes
  (`sq`, `en`, `de`, `fr`); never a fifth. A stable code + native label are stored
  (`{ preferred_language: "sq", language_label: "Shqip" }`).
- **Time zone** — `Intl.DateTimeFormat().resolvedOptions().timeZone`.
- **Country** — from the locale, validated against the ISO 3166 list (`countries.ts`); empty if unknown.
- **Date / time format** — from the locale (US → `MM/DD/YYYY` + 12h; else `DD/MM/YYYY` + 24h).

## Invitations

Sign-up no longer collects invites. The data layer and rules are unchanged and ready for an in-app
invite screen:

- `data/live/invites.ts` writes `workspace_invites/{inviteId}` with a **deterministic id**
  (`inviteIdFor(workspaceId, email)`) so re-inviting the same address is idempotent;
  `validateInviteEmail` (`views/onboarding/validation.ts`) checks format, self and duplicates.
- **Security** (enforced in `firestore.rules`): only the workspace **owner** may create an invite;
  role is constrained to `admin | member`; the inviter is pinned to the caller; reads are limited to
  workspace members or the invited email; `workspace_id`/`role` are immutable on update.
- **Email delivery is not configured**, and there is no acceptance page yet. The People page's
  "Invite people" button is still a placeholder.

## Key files

```
web/src/views/onboarding/
  index.tsx                  which screen shows (auth state → screen 1 / screen 2 / /app)
  create-account-screen.tsx  screen 1
  welcome-screen.tsx         screen 2 + finish
  regional.ts, countries.ts  silent regional detection
  options.ts                 supported languages, invite roles
  validation.ts              email/password + invite validation (pure)
web/src/views/public/
  auth-shell.tsx             shared frame for /login and sign-up (heading, card, fields, pixel light)
web/src/components/settings/
  security-section.tsx       email verification + two-factor (moved out of sign-up)
web/src/data/live/
  onboarding.ts              beginOnboarding, completeOnboarding (+ saveOnboardingProgress, unused by the UI now)
  workspace-bootstrap.ts     ensureWorkspace (idempotent fallback) + workspaceIdForUser
  invites.ts                 createInvite(s), getPendingInviteEmails, revokeInvite
  use-user-profile.ts        live users/{uid} subscription (gates routing)
firebase/
  firestore.rules            users, workspaces, workspace_invites rules
  functions/src/invites.ts   onInviteCreated (email-delivery seam)
```
