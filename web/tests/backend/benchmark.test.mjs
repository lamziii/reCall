import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ verifyIdToken: vi.fn(), configured: vi.fn() }))
vi.mock('../../../firebase/functions/node_modules/firebase-functions/lib/v2/providers/https.js', () => ({ onRequest: (_options, handler) => handler }))
vi.mock('../../../firebase/functions/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({ getAuth: () => ({ verifyIdToken: mocks.verifyIdToken }) }))
vi.mock('../../../firebase/functions/src/transcription/registry', () => ({
  getConfiguredProviders: mocks.configured, getProvider: vi.fn(), isProviderName: () => false, PROVIDER_NAMES: [],
}))
import { benchmarkTranscription } from '../../../firebase/functions/src/benchmarkTranscription'

beforeEach(() => { vi.clearAllMocks(); mocks.configured.mockReturnValue([]) })
const request = () => ({ method: 'POST', headers: { authorization: 'Bearer disposable-token' }, rawBody: Buffer.from('audio'), get: (name) => name === 'content-type' ? 'audio/webm' : undefined })
const response = () => ({ set: vi.fn().mockReturnThis(), status: vi.fn().mockReturnThis(), json: vi.fn(), send: vi.fn() })

it.each([{}, { recall_developer: false }, { recall_developer: 'true' }])('denies ordinary accounts before touching paid providers: %j', async (claims) => {
  mocks.verifyIdToken.mockResolvedValue({ uid: 'user', ...claims })
  const res = response()
  await benchmarkTranscription(request(), res)
  expect(res.status).toHaveBeenCalledWith(403)
  expect(mocks.configured).not.toHaveBeenCalled()
  expect(mocks.verifyIdToken).toHaveBeenCalledWith('disposable-token', true)
})
it('allows a developer to reach provider configuration', async () => {
  mocks.verifyIdToken.mockResolvedValue({ uid: 'developer', recall_developer: true })
  const res = response()
  await benchmarkTranscription(request(), res)
  expect(mocks.configured).toHaveBeenCalledOnce()
  expect(res.status).toHaveBeenCalledWith(503)
})
it('rejects revoked tokens before providers', async () => {
  mocks.verifyIdToken.mockRejectedValue(new Error('revoked'))
  const res = response()
  await benchmarkTranscription(request(), res)
  expect(res.status).toHaveBeenCalledWith(401)
  expect(mocks.configured).not.toHaveBeenCalled()
})
