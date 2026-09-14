// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DesktopOnly } from './desktop-only'
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('blocks app mounting on mobile and responds when the viewport becomes desktop sized', () => {
  let matches = false
  let notify = () => {}
  vi.stubGlobal('matchMedia', () => ({ matches, addEventListener: (_: string, cb: () => void) => { notify = cb }, removeEventListener: vi.fn() }))
  const mount = vi.fn()
  function App() { mount(); return <p>Workspace</p> }
  render(<DesktopOnly><App /></DesktopOnly>)
  expect(screen.getByText(/only available on desktop/)).toBeTruthy()
  expect(mount).not.toHaveBeenCalled()
  act(() => { matches = true; notify() })
  expect(screen.getByText('Workspace')).toBeTruthy()
  act(() => { matches = false; notify() })
  expect(screen.queryByText('Workspace')).toBeNull()
})
