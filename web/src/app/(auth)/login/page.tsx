'use client'
import { LoginPage } from '@/views/login'
import { RedirectIfAuthed } from '@/lib/auth/require-auth'

export default function Page() {
  return <RedirectIfAuthed><LoginPage /></RedirectIfAuthed>
}
