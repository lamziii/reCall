'use client'

/**
 * People page's "Add person" entry point (formerly a two-tab dialog — collapsed into one form with
 * two clear actions, since users don't think in terms of "invite" vs "contact" as separate flows).
 *
 * "Add to workspace" writes a workspace_invites doc (data/live/invites.ts); once accepted, the
 * trusted acceptInvite Cloud Function links the resulting `people` record to a real account — the
 * architecture from PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md is unchanged, only the UI is simplified.
 * "Save as contact" writes a `people` doc directly (data/live/people.ts) with no account attached.
 */
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { FormField } from '@/components/forms/form-field'
import { Input } from '@/components/forms/input'
import { Button } from '@/components/ui/button'
import { Caption, Small } from '@/components/typography'
import { UserPlus, Users } from '@/components/icons'
import { useToast } from '@/components/feedback/toast'
import { useWorkspace } from '@/data/live/workspace-context'
import { useAuth } from '@/lib/auth/auth-context'
import { createInvite } from '@/data/live/invites'
import { createPerson } from '@/data/live/people'
import { isValidEmail } from '@/views/onboarding/validation'

type Busy = 'workspace' | 'contact' | null

function OptionRow({
  icon,
  title,
  description,
  buttonLabel,
  busyLabel,
  busy,
  disabled,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  description: string
  buttonLabel: string
  busyLabel: string
  busy: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-raised text-subtle-foreground [&>svg]:size-4">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <Small className="font-medium text-foreground">{title}</Small>
          <Caption className="text-subtle-foreground">{description}</Caption>
        </div>
        <Button size="sm" variant="secondary" className="self-start" disabled={disabled || busy} onClick={onClick}>
          {busy ? busyLabel : buttonLabel}
        </Button>
      </div>
    </div>
  )
}

export function AddPersonDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { workspaceId } = useWorkspace()
  const { user } = useAuth()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setName('')
    setEmail('')
    setBusy(null)
    setError(null)
  }

  async function handleAddToWorkspace() {
    setError(null)
    if (!isValidEmail(email)) {
      setError('Enter a valid email address to add someone to the workspace.')
      return
    }
    setBusy('workspace')
    try {
      await createInvite({ workspaceId, email, role: 'member', invitedByUserId: user?.id ?? 'unknown', invitedByName: user?.name ?? 'A teammate' })
      onOpenChange(false)
      reset()
      toast({ title: 'Invitation sent', description: `${email} can now sign in and join this workspace.` })
    } catch {
      setBusy(null)
      toast({ title: "Couldn't send the invitation", description: 'Please try again.', variant: 'danger' })
    }
  }

  async function handleSaveContact() {
    setError(null)
    if (!name.trim()) {
      setError('Enter a name to save this contact.')
      return
    }
    setBusy('contact')
    try {
      await createPerson({ workspaceId, displayName: name, email: email.trim() || null, createdBy: user?.id ?? 'unknown' })
      onOpenChange(false)
      reset()
      toast({ title: 'Contact saved', description: `${name.trim()} now appears in People.` })
    } catch {
      setBusy(null)
      toast({ title: "Couldn't save this contact", description: 'Please try again.', variant: 'danger' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add person</DialogTitle>
          <DialogDescription>Enter their details, then choose what you'd like to do.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormField label="Name">
            {(f) => (
              <Input
                {...f}
                value={name}
                onChange={(e) => { setName(e.target.value); setError(null) }}
                placeholder="e.g. Jordan Smith"
                autoFocus
              />
            )}
          </FormField>
          <FormField label="Email" optional>
            {(f) => (
              <Input
                {...f}
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null) }}
                placeholder="jordan@company.com"
              />
            )}
          </FormField>
          {error && <Caption className="text-danger">{error}</Caption>}
        </div>

        <div className="flex flex-col gap-3">
          <OptionRow
            icon={<UserPlus />}
            title="Add to workspace"
            description="Sends them an invitation by email. Once they accept, they'll have full access to this workspace."
            buttonLabel="Send invitation"
            busyLabel="Sending…"
            busy={busy === 'workspace'}
            disabled={busy !== null}
            onClick={() => void handleAddToWorkspace()}
          />
          <OptionRow
            icon={<Users />}
            title="Save as contact"
            description="Adds them to your People list for reference. They won't have access to this workspace."
            buttonLabel="Save contact"
            busyLabel="Saving…"
            busy={busy === 'contact'}
            disabled={busy !== null}
            onClick={() => void handleSaveContact()}
          />
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
