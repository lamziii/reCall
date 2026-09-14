import { expect, it } from 'vitest'
import { isDocumentId } from '../../../firebase/functions/src/validation'
it('rejects nested Firestore paths and malformed query values', () => {
  for (const value of [null, undefined, [], ['id'], {}, '', ' ', '.', '..', '__reserved__', 'a/b/c', 'a\n', 'é'.repeat(751)]) expect(isDocumentId(value)).toBe(false)
  for (const value of ['session-123', 'ws-user_123', 'my recording', 'é'.repeat(750)]) expect(isDocumentId(value)).toBe(true)
})
