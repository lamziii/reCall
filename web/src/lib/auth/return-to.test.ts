import { describe, expect, it } from 'vitest'
import { authReturnTo, authRoute } from './return-to'

describe('authentication return destinations', () => {
  it('preserves protected deep links and filters', () => {
    expect(authReturnTo('?next=%2Fapp%2Fsessions%2F123%3Ftab%3Dnotes%23notes')).toBe('/app/sessions/123?tab=notes#notes')
    expect(authRoute('/login', '/app/notes?folder=work')).toBe('/login?next=%2Fapp%2Fnotes%3Ffolder%3Dwork')
  })
  it.each(['', '//evil.test/app', 'https://evil.test', 'javascript:alert(1)', '/app/../../login', '/application', '/app\\evil', 'http://[', '/app/../login', '/login'])('rejects external or non-app destination %s', (destination) => {
    expect(authReturnTo(`?${new URLSearchParams({ next: destination })}`)).toBe('/app')
  })
})
