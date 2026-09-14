'use client'

import { useState } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { Plus, Users } from '@/components/icons'
import { List, ListItem } from '@/components/data-display/list'
import { Avatar } from '@/components/data-display/avatar'
import { Badge } from '@/components/data-display/badge'
import { Button } from '@/components/ui/button'
import { Caption, Small } from '@/components/typography'
import { EmptyState } from '@/components/feedback/empty-state'
import { useToast } from '@/components/feedback/toast'
import { isLiveMode } from '@/data/live/data-mode'
import { ProjectMemberPickerDialog } from './project-member-picker-dialog'
import type { ProjectDetailData } from '@/data/projects/types'

export function ProjectMembers({ project, projectId }: { project: ProjectDetailData; projectId: string }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [pickerOpen, setPickerOpen] = useState(false)

  const { members, teams, people } = project
  const hasAnyone = teams.length > 0 || people.length > 0

  function openPicker() {
    if (isLiveMode) setPickerOpen(true)
    else toast({ title: 'Add people or teams', description: "This is a placeholder for the hackathon demo — it's not wired up to a backend yet." })
  }

  const addAction = (
    <Button size="sm" leftIcon={<Plus />} onClick={openPicker}>
      Add people or teams
    </Button>
  )

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <Small className="font-medium text-foreground">Owner</Small>
        <List>
          {members.map((member) => (
            <ListItem
              key={member.name}
              leading={<Avatar name={member.name} size="sm" />}
              trailing={member.isOwner ? <Badge variant="accent">Owner</Badge> : undefined}
              className="py-3"
            >
              <span className="flex flex-col">
                <span className="text-small font-medium text-foreground">{member.name}</span>
                <Caption className="text-subtle-foreground">{member.role}</Caption>
              </span>
            </ListItem>
          ))}
        </List>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Small className="font-medium text-foreground">Teams &amp; people</Small>
          {hasAnyone && addAction}
        </div>

        {!hasAnyone ? (
          <EmptyState
            icon={<Users />}
            title="Add people or teams"
            description="Bring in the people and teams working on this project to keep everything connected."
            action={addAction}
            className="py-12"
          />
        ) : (
          <div className="flex flex-col gap-4">
            {teams.length > 0 && (
              <div className="flex flex-col gap-2">
                <Caption className="text-subtle-foreground">Teams</Caption>
                <List>
                  {teams.map((team) => (
                    <ListItem
                      key={team.id}
                      interactive
                      onClick={() => navigate(`/app/teams/${team.id}`)}
                      leading={
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-subtle-foreground">
                          <Users className="size-4" />
                        </span>
                      }
                      trailing={<Badge variant="default">Team</Badge>}
                    >
                      <span className="text-small font-medium text-foreground">{team.name}</span>
                    </ListItem>
                  ))}
                </List>
              </div>
            )}

            {people.length > 0 && (
              <div className="flex flex-col gap-2">
                <Caption className="text-subtle-foreground">People</Caption>
                <List>
                  {people.map((person) => (
                    <ListItem
                      key={person.id}
                      interactive
                      onClick={() => navigate(`/app/people/${person.id}`)}
                      leading={<Avatar name={person.name} size="sm" />}
                      trailing={<Badge variant="default">Person</Badge>}
                    >
                      <span className="flex flex-col">
                        <span className="text-small font-medium text-foreground">{person.name}</span>
                        <Caption className="text-subtle-foreground">{person.role}</Caption>
                      </span>
                    </ListItem>
                  ))}
                </List>
              </div>
            )}
          </div>
        )}
      </section>

      {isLiveMode && (
        <ProjectMemberPickerDialog
          projectId={projectId}
          existingPersonIds={people.map((p) => p.id)}
          existingTeamIds={teams.map((t) => t.id)}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
        />
      )}
    </div>
  )
}
