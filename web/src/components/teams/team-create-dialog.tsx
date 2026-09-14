'use client'

/** Create-team dialog — the real entry point for making a Team (the old button was a demo placeholder). */
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { FormField } from '@/components/forms/form-field'
import { Input } from '@/components/forms/input'
import { Textarea } from '@/components/forms/textarea'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/feedback/toast'
import { useWorkspace } from '@/data/live/workspace-context'
import { useAuth } from '@/lib/auth/auth-context'
import { useNavigate } from '@/lib/router-compat'
import { createTeam } from '@/data/live/teams'

export function TeamCreateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { workspaceId } = useWorkspace()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setBusy(false)
  }

  async function handleCreate() {
    const trimmed = name.trim()
    if (!trimmed) return
    setBusy(true)
    try {
      const id = await createTeam({ workspaceId, name: trimmed, description: description.trim() || null, createdBy: user?.id ?? 'unknown' })
      onOpenChange(false)
      reset()
      navigate(`/app/teams/${id}`)
    } catch {
      setBusy(false)
      toast({ title: "Couldn't create the team", description: 'Please try again.', variant: 'danger' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New team</DialogTitle>
          <DialogDescription>Group people together so you can add them to sessions and projects at once.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormField label="Team name">
            {(f) => (
              <Input
                {...f}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Design"
                autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter') void handleCreate() }}
              />
            )}
          </FormField>

          <FormField label="Description" optional>
            {(f) => <Textarea {...f} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="What does this team work on?" />}
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!name.trim() || busy}>{busy ? 'Creating…' : 'Create team'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
