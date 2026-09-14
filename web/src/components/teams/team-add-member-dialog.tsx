'use client'

/** Team detail page's "Add member" entry point — picks from the workspace's People directory
 *  (data/live/people.ts) and writes a teams/{id}/members/{personId} row (data/live/teams.ts). */
import { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { SearchInput } from '@/components/forms/search-input'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/data-display/avatar'
import { List, ListItem } from '@/components/data-display/list'
import { EmptyState } from '@/components/feedback/empty-state'
import { Caption } from '@/components/typography'
import { useToast } from '@/components/feedback/toast'
import { useAuth } from '@/lib/auth/auth-context'
import { usePeopleListData } from '@/data/people/use-people-list-data'
import { addTeamMember } from '@/data/live/teams'

interface Props {
  teamId: string
  existingMemberIds: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TeamAddMemberDialog({ teamId, existingMemberIds, open, onOpenChange }: Props) {
  const { user } = useAuth()
  const { toast } = useToast()
  const { state } = usePeopleListData()
  const [search, setSearch] = useState('')
  const [addingId, setAddingId] = useState<string | null>(null)

  const candidates = useMemo(() => {
    if (state.status !== 'success') return []
    const query = search.trim().toLowerCase()
    return state.data.people.filter((p) => !existingMemberIds.includes(p.id) && (!query || `${p.name} ${p.email}`.toLowerCase().includes(query)))
  }, [state, search, existingMemberIds])

  async function handleAdd(personId: string) {
    setAddingId(personId)
    try {
      await addTeamMember(teamId, personId, user?.id ?? 'unknown')
    } catch {
      toast({ title: "Couldn't add this member", description: 'Please try again.', variant: 'danger' })
    } finally {
      setAddingId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add member</DialogTitle>
          <DialogDescription>Add someone from People to this team.</DialogDescription>
        </DialogHeader>

        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search people..." />

        {candidates.length === 0 ? (
          <EmptyState title="No one to add" description="Everyone matching your search is already on this team, or People is empty." className="py-8" />
        ) : (
          <List className="max-h-80 overflow-y-auto">
            {candidates.map((person) => (
              <ListItem
                key={person.id}
                leading={<Avatar name={person.name} size="sm" />}
                trailing={
                  <Button size="sm" variant="secondary" disabled={addingId === person.id} onClick={() => void handleAdd(person.id)}>
                    {addingId === person.id ? 'Adding…' : 'Add'}
                  </Button>
                }
              >
                {person.name}
                <Caption className="text-subtle-foreground"> · {person.role}</Caption>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  )
}
