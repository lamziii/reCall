import { useState } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { CheckSquare, FolderKanban, Mic, PenLine, Flag, User, type IconComponent } from '@/components/icons'
import { Surface } from '@/components/layout/surface'
import { Body, Caption, H1, Small, Title } from '@/components/typography'
import { useToast } from '@/components/feedback/toast'
import { isLiveMode } from '@/data/live/data-mode'
import { ProjectCreateDialog } from '@/components/projects/project-create-dialog'

type ActionTile = { icon: IconComponent; title: string; description: string; onClick: () => void }

const CONNECTED_NODES: { icon: IconComponent; label: string }[] = [
  { icon: Flag, label: 'Decision' },
  { icon: CheckSquare, label: 'Task' },
  { icon: FolderKanban, label: 'Project' },
  { icon: User, label: 'Person' },
]

function ConnectedKnowledgeVisual() {
  return (
    <div className="flex flex-col gap-3">
      <Caption className="text-subtle-foreground">How Recall connects your work</Caption>
      <Surface level="raised" border padding="lg" className="flex flex-col gap-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground">
            <Mic className="size-4" />
          </span>
          <div className="flex flex-col">
            <Small className="font-medium text-foreground">Meeting</Small>
            <Caption className="text-subtle-foreground">Recorded or imported</Caption>
          </div>
        </div>
        <div className="ml-[18px] flex flex-col gap-3 border-l border-border pl-6">
          {CONNECTED_NODES.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground">
                <Icon className="size-3.5" />
              </span>
              <Small className="text-muted-foreground">{label}</Small>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  )
}

export function EmptyWorkspace() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [createProjectOpen, setCreateProjectOpen] = useState(false)

  function placeholderAction(label: string) {
    toast({ title: label, description: "This is a placeholder for the hackathon demo — it's not wired up to a backend yet." })
  }

  const tiles: ActionTile[] = [
    { icon: Mic, title: 'Record a session', description: 'Capture a meeting and let Recall pull out what matters', onClick: () => navigate('/app/record') },
    { icon: PenLine, title: 'Create a note', description: 'Start a blank page for anything on your mind', onClick: () => navigate('/app/notes/new') },
    { icon: FolderKanban, title: 'Create a project', description: 'Give your work a long-term home', onClick: () => (isLiveMode ? setCreateProjectOpen(true) : placeholderAction('New Project')) },
  ]

  return (
    <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
      <div className="flex max-w-[560px] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <H1 as="h1">Welcome to Recall</H1>
          <Body className="max-w-[46ch] text-muted-foreground">
            Turn your meetings into connected knowledge — decisions, tasks, and projects that stay linked to where they came from.
          </Body>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {tiles.map(({ icon: Icon, title, description, onClick }) => (
            <Surface
              key={title}
              level="raised"
              border
              padding="lg"
              role="button"
              tabIndex={0}
              onClick={onClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onClick()
                }
              }}
              className="flex min-w-0 cursor-pointer flex-col gap-3 transition-colors hover:border-border-strong hover:bg-surface-overlay focus-visible:border-accent focus-visible:outline-none"
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-surface text-muted-foreground">
                <Icon className="size-5" />
              </span>
              <div className="flex flex-col gap-0.5">
                <Title>{title}</Title>
                <Body className="text-muted-foreground">{description}</Body>
              </div>
            </Surface>
          ))}
        </div>
      </div>
      <div className="hidden lg:block">
        <ConnectedKnowledgeVisual />
      </div>
      <ProjectCreateDialog open={createProjectOpen} onOpenChange={setCreateProjectOpen} />
    </div>
  )
}
