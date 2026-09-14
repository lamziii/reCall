// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './dropdown-menu'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './dialog'

afterEach(cleanup)
it('closed menus do not steal focus; opening supports keyboard selection and closes on selection', async () => {
  const selected = vi.fn()
  render(<><input aria-label="Editor" autoFocus /><DropdownMenu><DropdownMenuTrigger><button>Actions</button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onSelect={selected}>Duplicate</DropdownMenuItem><DropdownMenuItem>Trash</DropdownMenuItem></DropdownMenuContent></DropdownMenu></>)
  expect(document.activeElement).toBe(screen.getByRole('textbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Duplicate' })))
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Trash' }))
  fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }))
  expect(selected).toHaveBeenCalledOnce()
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Actions' }))
})
it('names dialogs and restores focus after closing', async () => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute('open', '') } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute('open') } })
  render(<Dialog><DialogTrigger><button>New project</button></DialogTrigger><DialogContent><DialogTitle>New project</DialogTitle><input aria-label="Project name" /></DialogContent></Dialog>)
  const trigger = screen.getByRole('button', { name: 'New project' })
  trigger.focus()
  fireEvent.click(trigger)
  expect(screen.getByRole('dialog', { name: 'New project' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(trigger)

})
