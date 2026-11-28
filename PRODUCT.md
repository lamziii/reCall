# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: small teams that live in meetings (product, engineering, agencies, startups) where
decisions and action items get lost between people after the call ends. Secondary: individual
professionals (founders, consultants, managers) with back-to-back calls. Recall sells both a solo
plan (Pro) and a team plan (Teams), so public pages are team-first but must make solo value clear.

## Product Purpose

Recall turns a recorded or pasted conversation into structured, trackable knowledge: a Session
Review (summary, topics, timeline, decisions, insights, risks, open questions), tasks that land on
a real board, notes, a calendar, and Recall AI, an assistant that answers from the workspace. The
public site (`/`, `/plans`, `/login`) explains this and gets people to start a trial or sign in.
Success = visitors understand the product within seconds and start a free trial.

## Positioning

"Not a notes app. Your organization's memory." A meeting does not stop at a summary: it becomes
decisions, tasks on a board, open questions and risks that stay linked and retrievable. Tuned for
Albanian and English first, with German and French supported.

## Operating Context

Meetings in person or on calls. Users record in the browser (or paste/import a transcript), take
notes in a floating picture-in-picture companion during the meeting, then work from the Session
Review, Tasks board, Calendar, Notes and Recall AI.

## Capabilities and Constraints

- Live today: browser recording with live transcript or transcript import; server transcription
  with speaker labels and an AI correction pass; AI Session Review; extracted tasks created on the
  board automatically; Recall AI assistant (streaming, workspace-grounded, cites sources); meeting
  companion (Document Picture-in-Picture); Notion-style notes; Home, Sessions, Tasks, Calendar.
- Plans: Recall Pro ($19/mo), Recall Teams ($29/user/mo), Enterprise (custom); 7-day free trial.
  Hours and limits come from `web/src/data/plans.ts`.
- The marketing site also describes planned capabilities (organization-wide search, joining video
  calls automatically, SSO/SCIM, SOC 2, regional storage, encryption claims). Confirmed by the
  founder on 2026-11-24: these are on the roadmap and stay on the public site before launch.
- Public pages are always dark; the app itself supports light and dark.

## Brand Commitments

- Name: Recall. Logo: white rounded-square "R" mark + "Recall" wordmark (on-dark variant).
- Taglines in use: "Turn every conversation into knowledge." · "Conversations become knowledge." ·
  "Not a notes app. Your organization's memory." · "A memory that never forgets." · "Your meetings.
  Remembered."
- Voice: calm, plain, confident, short sentences. No hype, no exclamation marks.
- The sibling `recall-waitlist` repo is the brand reference for public pages (founder-directed
  2026-11-24): its "pixel light" identity should carry over to the main site's public pages.
- Founder dislikes fully rounded (pill) buttons; prefers Inter only (no serif accents).

## Evidence on Hand

- Real product screenshot of a Session Review: `web/src/assets/marketing/recall-session-review.webp`.
- Logos: `web/src/assets/branding/`.
- No customer logos, testimonials, metrics or case studies exist; never fabricate them.

## Product Principles

- Every meeting should end with something written down: decisions, owners, open questions.
- Show the product doing its job rather than describing it.
- Calm over clever: plain words, no hype.
- Albanian and English are first-class, not an afterthought.
