'use client'

/**
 * Project detail's "Add people or teams" entry point. Searches People AND Teams together, clearly
 * labeled by kind, and writes a projects/{id}/members/{type_refId} row (data/live/projects-store.ts)
 * — the TEAM reference only, never its current member list, so the project keeps following a team's
 * roster dynamically (see LiveProjectMemberDoc's comment).
 */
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
import { useTeamsListData } from '@/data/teams/use-teams-list-data'
import { addProjectMember } from '@/data/live/projects-store'

interface Props {
  projectId: string
  existingPersonIds: string[]
  existingTeamIds: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

type Candidate = { id: string; name: string; sub: string; kind: 'person' | 'team' }

export function ProjectMemberPickerDialog({ projectId, existingPersonIds, existingTeamIds, open, onOpenChange }: Props) {
  const { user } = useAuth()
  const { toast } = useToast()
  const { state: peopleState } = usePeopleListData()
  const { state: teamsState } = useTeamsListData()
  const [search, setSearch] = useState('')
  const [addingId, setAddingId] = useState<string | null>(null)

  const candidates = useMemo<Candidate[]>(() => {
    const query = search.trim().toLowerCase()
    const people =
      peopleState.status === 'success'
        ? peopleState.data.people
            .filter((p) => !existingPersonIds.includes(p.id) && (!query || `${p.name} ${p.email}`.toLowerCase().includes(query)))
            .map((p): Candidate => ({ id: p.id, name: p.name, sub: p.role, kind: 'person' }))
        : []
    const teams =
      teamsState.status === 'success'
        ? teamsState.data.teams
            .filter((t) => !existingTeamIds.includes(t.id) && (!query || t.name.toLowerCase().includes(query)))
            .map((t): Candidate => ({ id: t.id, name: t.name, sub: `${t.memberCount} member${t.memberCount === 1 ? '' : 's'}`, kind: 'team' }))
        : []
    return [...teams, ...people]
  }, [peopleState, teamsState, search, existingPersonIds, existingTeamIds])

  async function handleAdd(candidate: Candidate) {
    setAddingId(candidate.id)
    try {
      await addProjectMember(projectId, candidate.kind, candidate.id, user?.id ?? 'unknown')
    } catch {
      toast({ title: `Couldn't add ${candidate.name}`, description: 'Please try again.', variant: 'danger' })
    } finally {
      setAddingId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add people or teams</DialogTitle>
          <DialogDescription>Search your workspace — add individual people or whole teams to this project.</DialogDescription>
        </DialogHeader>

        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Search people and teams..." />

        {candidates.length === 0 ? (
          <EmptyState title="Nothing to add" description="Everyone matching your search is already on this project, or your workspace is empty." className="py-8" />
        ) : (
          <List className="max-h-80 overflow-y-auto">
            {candidates.map((candidate) => (
              <ListItem
                key={`${candidate.kind}-${candidate.id}`}
                leading={<Avatar name={candidate.name} size="sm" />}
                trailing={
                  <Button size="sm" variant="secondary" disabled={addingId === candidate.id} onClick={() => void handleAdd(candidate)}>
                    {addingId === candidate.id ? 'Adding…' : 'Add'}
                  </Button>
                }
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-small font-medium text-foreground">
                    {candidate.name} <span className="font-normal text-subtle-foreground">— {candidate.kind === 'team' ? 'Team' : 'Person'}</span>
                  </span>
                  <Caption className="text-subtle-foreground">{candidate.sub}</Caption>
                </span>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  )
}
