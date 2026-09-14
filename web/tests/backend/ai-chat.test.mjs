import { EventEmitter } from 'node:events'
import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ verify: vi.fn(), reserve: vi.fn(), refund: vi.fn(), stream: vi.fn(), member: vi.fn() }))
vi.mock('../../../firebase/functions/node_modules/firebase-functions/lib/v2/providers/https.js', () => ({ onRequest: (_options, handler) => handler }))
vi.mock('../../../firebase/functions/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({ getAuth: () => ({ verifyIdToken: mocks.verify }) }))
vi.mock('../../../firebase/functions/src/admin', () => ({ db: { doc: () => ({ collection: () => ({ doc: () => ({ get: mocks.member }) }) }) } }))
vi.mock('../../../firebase/functions/src/ai/usage', () => ({ reserveAiQuestion: mocks.reserve, refundAiQuestion: mocks.refund }))
vi.mock('../../../firebase/functions/src/aiEnvironment', () => ({ isAiConfigured: () => true, getAiEnvironment: () => ({ apiKey: 'test-key', model: 'test-model' }) }))
vi.mock('../../../firebase/functions/src/ai/context-retrieval', () => ({ getAIContext: async () => ({ text: '', entities: [] }) }))
vi.mock('../../../firebase/functions/node_modules/@anthropic-ai/sdk/index.mjs', () => ({ default: class {
  static RateLimitError = class extends Error {}
  messages = { stream: mocks.stream }
} }))
import { recallAiChat } from '../../../firebase/functions/src/recallAiChat'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.verify.mockResolvedValue({ uid: 'member' })
  mocks.member.mockResolvedValue({ exists: true })
  mocks.reserve.mockResolvedValue({ status: 'reserved' })
  mocks.refund.mockResolvedValue(undefined)
})
function exchange() {
  const req = Object.assign(new EventEmitter(), { method: 'POST', headers: { authorization: 'Bearer test-token' }, body: { workspaceId: 'workspace', messages: [{ role: 'user', content: 'What was decided?' }] } })
  const res = Object.assign(new EventEmitter(), { destroyed: false, writableEnded: false, set: vi.fn().mockReturnThis(), status: vi.fn().mockReturnThis(), json: vi.fn(), flushHeaders: vi.fn(), write: vi.fn(), end: vi.fn(function () { this.writableEnded = true }) })
  return { req, res }
}
it('request body completion does not abort an answer', async () => {
  const { req, res } = exchange()
  const abort = vi.fn()
  mocks.stream.mockReturnValue({ abort, async *[Symbol.asyncIterator]() { req.emit('close'); yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Answer' } } }, finalMessage: async () => ({ stop_reason: 'end_turn' }) })
  await recallAiChat(req, res)
  expect(abort).not.toHaveBeenCalled()
  expect(res.write).toHaveBeenCalledWith('data: {"type":"done"}\n\n')
  expect(mocks.refund).not.toHaveBeenCalled()
  expect(res.listenerCount('close')).toBe(0)
})
it('client response disconnect aborts provider work without refunding a deliberate cancellation', async () => {
  const { req, res } = exchange()
  const abort = vi.fn()
  mocks.stream.mockReturnValue({ abort, async *[Symbol.asyncIterator]() { res.destroyed = true; res.emit('close'); throw Object.assign(new Error('cancelled'), { name: 'AbortError' }) } })
  await recallAiChat(req, res)
  expect(abort).toHaveBeenCalledOnce()
  expect(mocks.refund).not.toHaveBeenCalled()
  expect(res.end).not.toHaveBeenCalled()
  expect(res.listenerCount('close')).toBe(0)
})
it('quota exhaustion never starts a provider', async () => {
  const { req, res } = exchange()
  mocks.reserve.mockResolvedValue({ status: 'exhausted' })
  await recallAiChat(req, res)
  expect(res.status).toHaveBeenCalledWith(402)
  expect(mocks.stream).not.toHaveBeenCalled()
})
it('refusal refunds its reserved question', async () => {
  const { req, res } = exchange()
  mocks.stream.mockReturnValue({ abort: vi.fn(), async *[Symbol.asyncIterator]() {}, finalMessage: async () => ({ stop_reason: 'refusal' }) })
  await recallAiChat(req, res)
  expect(mocks.refund).toHaveBeenCalledOnce()
  expect(res.end).toHaveBeenCalledOnce()
})
it('provider setup failure refunds the question and closes the response', async () => {
  const { req, res } = exchange()
  mocks.stream.mockImplementation(() => { throw new Error('provider unavailable') })
  await recallAiChat(req, res)
  expect(mocks.refund).toHaveBeenCalledOnce()
  expect(res.end).toHaveBeenCalledOnce()
})
