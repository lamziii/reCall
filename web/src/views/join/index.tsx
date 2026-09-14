'use client'

/**
 * Invite-acceptance page (`/join?invite=<id>`). Loads the invite, gates through sign-in if needed
 * (preserving the invite id via the existing `next` redirect pattern — see lib/auth/return-to.ts),
 * then calls the trusted acceptInvite Cloud Function. No client ever writes `status: 'accepted'`
 * directly; firestore.rules blocks that on purpose (see PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md).
 *
 * Known limitation: Recall is single-workspace-per-user today (WorkspaceProvider always resolves the
 * signed-in user's OWN `ws-{uid}`). Accepting an invite creates real membership + a linked Person in
 * the inviter's workspace, but there is no workspace-switcher UI yet to actually browse that
 * workspace's data — see the roadmap's "next recommended tasks" for this follow-up.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from '@/lib/router-compat'
import { useAuth } from '@/lib/auth/auth-context'
import { authRoute } from '@/lib/auth/return-to'
import { loadInvite, type InviteDoc } from '@/data/live/invites'
import { acceptInvite } from '@/lib/firebase/functions'
import { Button } from '@/components/ui/button'
import { H2, Body, Caption } from '@/components/typography'
import { AlertTriangle, CheckCircle2 } from '@/components/icons'

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', member: 'Member' }

type LoadState = { status: 'loading' } | { status: 'not-found' } | { status: 'error'; message: string } | { status: 'ready'; invite: InviteDoc }
type AcceptState = { status: 'idle' | 'accepting' } | { status: 'done' } | { status: 'error'; message: string }

export function JoinPage() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inviteId = searchParams.get('invite') ?? ''

  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [accept, setAccept] = useState<AcceptState>({ status: 'idle' })

  useEffect(() => {
    if (!inviteId) {
      setLoad({ status: 'not-found' })
      return
    }
    let cancelled = false
    loadInvite(inviteId)
      .then((invite) => {
        if (cancelled) return
        setLoad(invite ? { status: 'ready', invite } : { status: 'not-found' })
      })
      .catch(() => { if (!cancelled) setLoad({ status: 'error', message: "Couldn't load this invitation." }) })
    return () => { cancelled = true }
  }, [inviteId])

  useEffect(() => {
    if (authLoading || user) return
    navigate(authRoute('/login', `/join?invite=${encodeURIComponent(inviteId)}`), { replace: true })
  }, [authLoading, user, inviteId, navigate])

  async function handleAccept() {
    setAccept({ status: 'accepting' })
    try {
      await acceptInvite(inviteId)
      setAccept({ status: 'done' })
    } catch (err) {
      setAccept({ status: 'error', message: err instanceof Error ? err.message : "Couldn't accept this invitation." })
    }
  }

  if (authLoading || !user || load.status === 'loading') {
    return (
      <Centered>
        <div className="size-6 animate-spin rounded-full border-2 border-border-subtle border-t-foreground" aria-hidden />
      </Centered>
    )
  }

  if (load.status === 'not-found') {
    return (
      <Centered>
        <AlertTriangle className="size-8 text-danger" aria-hidden />
        <H2>Invitation not found</H2>
        <Body className="max-w-sm text-center text-muted-foreground">This invitation link is invalid, or it may have been revoked.</Body>
        <Button onClick={() => navigate('/app')}>Go to Recall</Button>
      </Centered>
    )
  }

  if (load.status === 'error') {
    return (
      <Centered>
        <AlertTriangle className="size-8 text-danger" aria-hidden />
        <Body>{load.message}</Body>
      </Centered>
    )
  }

  if (accept.status === 'done') {
    return (
      <Centered>
        <CheckCircle2 className="size-8 text-success" aria-hidden />
        <H2>You're in</H2>
        <Body className="max-w-sm text-center text-muted-foreground">You've joined as {ROLE_LABEL[load.invite.role] ?? load.invite.role}.</Body>
        <Button onClick={() => navigate('/app')}>Continue to Recall</Button>
      </Centered>
    )
  }

  const { invite } = load
  return (
    <Centered>
      <H2>Join this workspace</H2>
      <Body className="max-w-sm text-center text-muted-foreground">
        You've been invited to join as <strong>{ROLE_LABEL[invite.role] ?? invite.role}</strong>.
      </Body>
      {accept.status === 'error' && <Caption className="text-danger">{accept.message}</Caption>}
      <Button onClick={handleAccept} disabled={accept.status === 'accepting'}>
        {accept.status === 'accepting' ? 'Joining…' : 'Accept invitation'}
      </Button>
    </Centered>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-3 bg-bg px-6 text-center">{children}</div>
}
