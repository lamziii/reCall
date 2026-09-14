import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { initializeApp, deleteApp } from '../../../firebase/functions/node_modules/firebase-admin/lib/esm/app/index.js'
import { getFirestore } from '../../../firebase/functions/node_modules/firebase-admin/lib/esm/firestore/index.js'
import { reserveAiQuestion, refundAiQuestion } from '../../../firebase/functions/src/ai/usage'

let app, db
const month = '2026-09'
beforeAll(() => {
  // Hardcoded demo project and localhost: these tests must never charge or mutate a live account.
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
  app = initializeApp({ projectId: 'demo-recall-ai-usage' }, 'quota-tests')
  db = getFirestore(app)
})
beforeEach(async () => {
  await db.doc('workspaces/quota').set({ plan: 'pro', ai_usage: { [month]: 99 }, bonus_ai_questions: 0 })
  await db.doc('workspaces/quota/members/member').set({ role: 'member' })
})
afterAll(async () => {
  await db.recursiveDelete(db.doc('workspaces/quota'))
  await db.terminate()
  await deleteApp(app)
})
it('allows exactly one of concurrent requests to reserve the last question', async () => {
  const results = await Promise.all(Array.from({ length: 5 }, () => reserveAiQuestion(db, 'quota', 'member', month)))
  expect(results.filter(r => r.status === 'reserved')).toHaveLength(1)
  expect(results.filter(r => r.status === 'exhausted')).toHaveLength(4)
  expect((await db.doc('workspaces/quota').get()).data().ai_usage[month]).toBe(100)
})
it('rejects nonmembers without modifying usage', async () => {
  expect((await reserveAiQuestion(db, 'quota', 'outsider', month)).status).toBe('forbidden')
  expect((await db.doc('workspaces/quota').get()).data().ai_usage[month]).toBe(99)
})
it('refunds a failed reservation without losing concurrent successful usage', async () => {
  await db.doc('workspaces/quota').update({ [`ai_usage.${month}`]: 98 })
  await Promise.all([reserveAiQuestion(db, 'quota', 'member', month), reserveAiQuestion(db, 'quota', 'member', month)])
  await refundAiQuestion(db, 'quota', month)
  expect((await db.doc('workspaces/quota').get()).data().ai_usage[month]).toBe(99)
})
it('uses trusted bonus entitlement and rejects malformed stored counters', async () => {
  await db.doc('workspaces/quota').update({ [`ai_usage.${month}`]: 100, bonus_ai_questions: 1 })
  expect((await reserveAiQuestion(db, 'quota', 'member', month)).status).toBe('reserved')
  expect((await reserveAiQuestion(db, 'quota', 'member', month)).status).toBe('exhausted')
  await db.doc('workspaces/quota').update({ [`ai_usage.${month}`]: -1 })
  await expect(reserveAiQuestion(db, 'quota', 'member', month)).rejects.toThrow('Invalid stored AI quota')
})
