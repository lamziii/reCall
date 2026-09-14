import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { serverTimestamp } from 'firebase/firestore'
const holder = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@/lib/firebase/firestore', () => ({ getDb: () => holder.db }))
import { ensureWorkspace } from '@/data/live/workspace-bootstrap'
import { completeOnboarding } from '@/data/live/onboarding'
let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-recall-readiness', firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('../firebase/firestore.rules', 'utf8') } })
})
afterAll(async () => { await env?.cleanup() })
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const owner of ['alice', 'bob']) {
      await ctx.firestore().doc(`workspaces/ws-${owner}`).set({ owner_id: owner, name: owner, plan: 'pro', created_at: new Date(0), ai_usage: { '2026-09': 5 } })
      await ctx.firestore().doc(`workspaces/ws-${owner}/members/${owner}`).set({ role: 'owner' })
    }
    await ctx.firestore().doc('workspaces/ws-alice/members/member').set({ role: 'member' })
  })
})

describe('workspace authorization and atomic bootstrap', () => {
  it('creates a new workspace, owner and profile together; concurrent retries preserve them', async () => {
    holder.db = env.authenticatedContext('new-user').firestore()
    const user = { id: 'new-user', name: 'New User', email: 'new@example.test' }
    await assertSucceeds(Promise.all([ensureWorkspace(user), ensureWorkspace(user)]))
    const db = env.authenticatedContext('new-user').firestore()
    await db.doc('workspaces/ws-new-user').update({ name: 'Keep my name' })
    await db.doc('users/new-user').update({ onboarding_completed: true, display_name: 'Keep my profile' })
    await ensureWorkspace(user)
    expect((await db.doc('workspaces/ws-new-user').get()).data()?.name).toBe('Keep my name')
    expect((await db.doc('users/new-user').get()).data()?.onboarding_completed).toBe(true)
  })
  it('blocks spoofed ownership and new-workspace entitlement injection', async () => {
    const db = env.authenticatedContext('alice').firestore()
    const base = { owner_id: 'alice', name: 'New', plan: 'pro', created_at: serverTimestamp() }
    await assertFails(db.doc('workspaces/evil').set({ ...base, owner_id: 'bob' }))
    await assertFails(db.doc('workspaces/evil').set({ ...base, bonus_ai_questions: 1_000_000 }))
    await assertFails(db.doc('workspaces/evil').set({ ...base, plan: 'teams' }))
  })
  it.each(['owner_id', 'plan', 'created_at', 'ai_usage', 'bonus_ai_questions', 'bonus_minutes'])('protects server field %s even from the workspace owner', async (field) => {
    const db = env.authenticatedContext('alice').firestore()
    await assertFails(db.doc('workspaces/ws-alice').update({ [field]: field === 'plan' ? 'teams' : 0 }))
  })
  it('allows descriptive edits but blocks non-owners and client workspace deletion', async () => {
    await assertSucceeds(env.authenticatedContext('alice').firestore().doc('workspaces/ws-alice').update({ name: 'Renamed' }))
    await assertFails(env.authenticatedContext('member').firestore().doc('workspaces/ws-alice').update({ name: 'Hijacked' }))
    await assertFails(env.authenticatedContext('alice').firestore().doc('workspaces/ws-alice').delete())
  })
  it('cannot elevate a member or remove the canonical owner', async () => {
    const owner = env.authenticatedContext('alice').firestore()
    const member = env.authenticatedContext('member').firestore()
    await assertFails(member.doc('workspaces/ws-alice/members/member').update({ role: 'owner' }))
    await assertFails(owner.doc('workspaces/ws-alice/members/member').update({ role: 'owner' }))
    await assertFails(owner.doc('workspaces/ws-alice/members/alice').delete())
  })
  it('commits onboarding only when the matching workspace write succeeds', async () => {
    holder.db = env.authenticatedContext('alice').firestore()
    await assertFails(completeOnboarding({ uid: 'alice', workspaceId: 'ws-bob', finalStep: 8 }))
    expect((await env.authenticatedContext('alice').firestore().doc('users/alice').get()).exists).toBe(false)
    await assertSucceeds(completeOnboarding({ uid: 'alice', workspaceId: 'ws-alice', finalStep: 8, workspace: { plan: 'teams', name: 'Team preference' } }))
    const ws = (await env.authenticatedContext('alice').firestore().doc('workspaces/ws-alice').get()).data()
    expect(ws?.plan).toBe('pro')
    expect(ws?.requested_plan).toBe('teams')
  })
})

describe('tenant boundaries', () => {
  it.each(['sessions', 'documents', 'projects', 'tasks', 'notes', 'note_folders'])('prevents moving %s into a foreign workspace', async (collection) => {
    const db = env.authenticatedContext('alice').firestore()
    const ref = db.doc(`${collection}/item`)
    await assertSucceeds(ref.set({ workspace_id: 'ws-alice', author_id: 'alice' }))
    await assertFails(ref.update({ workspace_id: 'ws-bob' }))
    await assertFails(env.authenticatedContext('bob').firestore().doc(`${collection}/item`).get())
  })
  it('keeps personal notes private from workspace peers', async () => {
    await env.authenticatedContext('alice').firestore().doc('notes/private').set({ workspace_id: 'ws-alice', author_id: 'alice' })
    await assertFails(env.authenticatedContext('member').firestore().doc('notes/private').get())
  })
  it('requires an explicit developer claim for internal data', async () => {
    await assertFails(env.authenticatedContext('alice').firestore().doc('development_tasks/task').set({ title: 'Customer write' }))
    await assertSucceeds(env.authenticatedContext('developer', { recall_developer: true }).firestore().doc('development_tasks/task').set({ title: 'Developer write' }))
    await assertFails(env.unauthenticatedContext().firestore().doc('development_tasks/task').get())
  })
  it('prevents invitee rewrites and requires verified email to read an invite', async () => {
    const invite = { workspace_id: 'ws-alice', normalized_email: 'guest@example.test', role: 'member', status: 'pending', invited_by_user_id: 'alice' }
    await assertSucceeds(env.authenticatedContext('alice').firestore().doc('workspace_invites/invite').set(invite))
    const guest = env.authenticatedContext('guest', { email: 'guest@example.test', email_verified: true }).firestore().doc('workspace_invites/invite')
    await assertSucceeds(guest.get())
    await assertFails(guest.update({ role: 'admin' }))
    await assertFails(guest.update({ normalized_email: 'attacker@example.test' }))
    await assertFails(guest.update({ status: 'accepted' }))
    await assertFails(env.authenticatedContext('unverified', { email: 'guest@example.test', email_verified: false }).firestore().doc('workspace_invites/invite').get())
  })
})

describe('people and teams', () => {
  it('allows workspace-member CRUD on people but blocks cross-tenant access and client-set user_id', async () => {
    const alice = env.authenticatedContext('alice').firestore()
    const bob = env.authenticatedContext('bob').firestore()
    await assertSucceeds(alice.doc('people/p1').set({ workspace_id: 'ws-alice', display_name: 'Guest', email: null, normalized_email: null, user_id: null, status: 'external', created_by: 'alice' }))
    // A client can never set user_id on create — that seam is reserved for the trusted acceptInvite Function.
    await assertFails(alice.doc('people/p2').set({ workspace_id: 'ws-alice', display_name: 'Hijack', user_id: 'alice', status: 'active', created_by: 'alice' }))
    await assertSucceeds(alice.doc('people/p1').update({ display_name: 'Renamed' }))
    // Nor can a client change user_id on update, or move the person into another workspace.
    await assertFails(alice.doc('people/p1').update({ user_id: 'alice' }))
    await assertFails(alice.doc('people/p1').update({ workspace_id: 'ws-bob' }))
    await assertFails(bob.doc('people/p1').get())
    // bob is not a member of ws-alice, so he cannot plant a person there either.
    await assertFails(bob.doc('people/foreign').set({ workspace_id: 'ws-alice', display_name: 'x', user_id: null, status: 'external', created_by: 'bob' }))
  })

  it('allows workspace-member CRUD on teams and their membership subcollection, blocks cross-tenant', async () => {
    const alice = env.authenticatedContext('alice').firestore()
    const member = env.authenticatedContext('member').firestore()
    const bob = env.authenticatedContext('bob').firestore()
    await assertSucceeds(alice.doc('teams/t1').set({ workspace_id: 'ws-alice', name: 'Design', created_by: 'alice' }))
    await assertSucceeds(member.doc('teams/t1').update({ name: 'Design Team' }))
    await assertFails(alice.doc('teams/t1').update({ workspace_id: 'ws-bob' }))
    await assertFails(bob.doc('teams/t1').get())

    await assertSucceeds(alice.doc('people/p1').set({ workspace_id: 'ws-alice', display_name: 'Guest', user_id: null, status: 'external', created_by: 'alice' }))
    await assertSucceeds(member.doc('teams/t1/members/p1').set({ person_id: 'p1', added_by: 'member' }))
    await assertSucceeds(alice.doc('teams/t1/members/p1').get())
    await assertFails(bob.doc('teams/t1/members/p1').get())
    await assertFails(bob.doc('teams/t1/members/p1').set({ person_id: 'p1', added_by: 'bob' }))
    await assertSucceeds(member.doc('teams/t1/members/p1').delete())
  })

  it('allows workspace-member CRUD on project members, enforces the type_refId doc-id convention, and blocks cross-tenant', async () => {
    const alice = env.authenticatedContext('alice').firestore()
    const member = env.authenticatedContext('member').firestore()
    const bob = env.authenticatedContext('bob').firestore()
    await assertSucceeds(alice.doc('projects/proj1').set({ workspace_id: 'ws-alice', owner_id: 'alice', name: 'Website Redesign', type: 'general', status: 'active' }))
    await assertSucceeds(alice.doc('people/p1').set({ workspace_id: 'ws-alice', display_name: 'Greg', user_id: null, status: 'external', created_by: 'alice' }))
    await assertSucceeds(alice.doc('teams/t1').set({ workspace_id: 'ws-alice', name: 'Design', created_by: 'alice' }))

    // Adding a Person: doc id must match `person_<ref_id>` (integrity, not just convention).
    await assertSucceeds(member.doc('projects/proj1/members/person_p1').set({ type: 'person', ref_id: 'p1', added_by: 'member' }))
    await assertFails(member.doc('projects/proj1/members/wrong_id').set({ type: 'person', ref_id: 'p1', added_by: 'member' }))
    // Adding a Team stores the TEAM reference only — never its member list.
    await assertSucceeds(member.doc('projects/proj1/members/team_t1').set({ type: 'team', ref_id: 't1', added_by: 'member' }))
    await assertFails(alice.doc('projects/proj1/members/bogus_x').set({ type: 'bogus', ref_id: 'x', added_by: 'alice' }))

    await assertSucceeds(alice.doc('projects/proj1/members/person_p1').get())
    await assertFails(bob.doc('projects/proj1/members/person_p1').get())
    await assertFails(bob.doc('projects/proj1/members/person_p1').set({ type: 'person', ref_id: 'p1', added_by: 'bob' }))
    await assertSucceeds(member.doc('projects/proj1/members/team_t1').delete())
  })
})
