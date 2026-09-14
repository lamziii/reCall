import { useNavigate, useLocation } from '@/lib/router-compat'
import { Bell, CheckSquare, FolderKanban, Menu, Mic, NotebookText, Plus, User } from '@/components/icons'
import { Header } from '@/components/layout/header'
import { IconButton } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { SearchTrigger } from './search-trigger'
import { NotificationsMenu } from './notifications-menu'
import { ProfileMenu } from './profile-menu'
import { ThemeToggle } from '@/app/theme/theme-toggle'
import { RecallAiTrigger } from '@/components/ai/recall-ai-trigger'
import { APP_BASE, getActiveNavItem } from './nav-config'

// Global "Create new" actions. New note reuses the standalone-note creation flow (/app/notes/new →
// createNote → redirect to the real id), same as the Notes sidebar — no separate persistence path.
const CREATE_ITEMS = [
  { label: 'New session', to: `${APP_BASE}/sessions`, icon: Mic },
  { label: 'New note', to: `${APP_BASE}/notes/new`, icon: NotebookText },
  { label: 'New project', to: `${APP_BASE}/projects`, icon: FolderKanban },
  { label: 'New task', to: `${APP_BASE}/tasks`, icon: CheckSquare },
]

export interface RecallTopbarProps {
  onOpenSearch: () => void
  onOpenMobileNav: () => void
  showMobileMenuButton: boolean
  aiOpen: boolean
  onToggleAi: () => void
}

export function RecallTopbar({ onOpenSearch, onOpenMobileNav, showMobileMenuButton, aiOpen, onToggleAi }: RecallTopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const title = getActiveNavItem(location.pathname)?.label ?? 'Recall'

  return (
    <Header
      className="gap-1 border-b border-transparent bg-bg/80 px-3 backdrop-blur-sm sm:gap-3 sm:px-5"
      left={
        <>
          {showMobileMenuButton && <IconButton icon={<Menu />} label="Open navigation" variant="ghost" className="size-11" onClick={onOpenMobileNav} />}
          <span className="hidden truncate text-body font-semibold text-foreground sm:block">{title}</span>
        </>
      }
      center={<div data-tour="search"><SearchTrigger onClick={onOpenSearch} /></div>}
      right={
        <>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <IconButton data-tour="create" icon={<Plus />} label="Quick add" variant="secondary" className="size-11 sm:size-9" />
            </DropdownMenuTrigger>
            <DropdownMenuContent width={192} placement="bottom-end">
              <DropdownMenuLabel>Create new</DropdownMenuLabel>
              {CREATE_ITEMS.map((item) => (
                <DropdownMenuItem key={item.to} icon={<item.icon />} onSelect={() => navigate(item.to)}>
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="hidden lg:contents"><NotificationsMenu trigger={<IconButton icon={<Bell />} label="Notifications" variant="ghost" />} /><ThemeToggle /></div>
          <RecallAiTrigger open={aiOpen} onClick={onToggleAi} />
          <ProfileMenu trigger={<IconButton icon={<User />} label="Profile" variant="ghost" className="size-11 sm:size-9" />} />
        </>
      }
    />
  )
}
