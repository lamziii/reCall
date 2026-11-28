import { useLocation, useNavigate } from '@/lib/router-compat'
import { Bell, CircleQuestionMark, PanelLeftClose, PanelLeftOpen, Pin, Settings, SquarePen, Trash2, User } from 'lucide-react'
import { useRecallAiStore, type AiChat } from '@/lib/ai/recall-ai-provider'
import { Sidebar, SidebarHeader, SidebarSection, SidebarItem, SidebarButtonItem, SidebarFooter } from '@/components/layout/sidebar'
import { Logo } from '@/components/branding/logo'
import { IconButton } from '@/components/ui/button'
import { UserMenuTrigger } from '@/components/data-display/user-menu-trigger'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { NotificationsMenu } from './notifications-menu'
import { ProfileMenu } from './profile-menu'
import { APP_BASE, MAIN_NAV, WORKSPACE_NAV } from './nav-config'
import { useWorkspaceName } from '@/data/live/use-workspace-name'
import { useAuth } from '@/lib/auth/auth-context'
import { cn } from '@/lib/utils'

export interface RecallSidebarProps {
  collapsed: boolean
  onToggleCollapsed?: () => void
  /** Hide the collapse/expand affordance — the mobile slide-over is always shown full-width and dismisses via its own close button instead. */
  showCollapseToggle?: boolean
}

/** The one permanent left-hand nav — same instance whether it's rendered inline (desktop/tablet) or inside a Sheet (mobile). */
export function RecallSidebar({ collapsed, onToggleCollapsed, showCollapseToggle = true }: RecallSidebarProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const workspaceName = useWorkspaceName()
  const { user } = useAuth()
  const ai = useRecallAiStore()
  const onHome = pathname === APP_BASE
  // Home is Recall AI: past chats live here, pinned first, like any chat app's sidebar.
  const chats = [...ai.chats.filter((c) => c.pinned), ...ai.chats.filter((c) => !c.pinned)].slice(0, 15)

  function newChat() {
    ai.newChat()
    navigate(APP_BASE)
  }

  function openChat(id: string) {
    ai.openChat(id)
    navigate(APP_BASE)
  }

  return (
    <Sidebar collapsed={collapsed} className="recall-sidebar">
      <SidebarHeader className={cn('justify-between', collapsed && 'justify-center')}>
        <a href="/" className="focus-ring flex shrink-0 items-center rounded-md" aria-label="Recall home">
          <Logo size="sm" />
        </a>
        {showCollapseToggle && !collapsed && (
          <IconButton icon={<PanelLeftClose />} label="Collapse sidebar" variant="ghost" size="sm" onClick={onToggleCollapsed} />
        )}
      </SidebarHeader>

      {showCollapseToggle && collapsed ? (
        <div className="flex justify-center px-2 pb-2">
          <IconButton icon={<PanelLeftOpen />} label="Expand sidebar" variant="ghost" size="sm" onClick={onToggleCollapsed} />
        </div>
      ) : (
        <div className="px-2 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <UserMenuTrigger name={workspaceName} subtitle={user?.email ?? 'Workspace'} />
            </DropdownMenuTrigger>
            <DropdownMenuContent width={208}>
              <DropdownMenuLabel>Workspace</DropdownMenuLabel>
              <DropdownMenuItem icon={<Settings />} onSelect={() => navigate(`${APP_BASE}/settings`)}>
                Workspace settings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <SidebarSection>
          <SidebarButtonItem icon={<SquarePen />} onClick={newChat} className="text-foreground">
            New chat
          </SidebarButtonItem>
        </SidebarSection>

        <SidebarSection label="Main">
          {MAIN_NAV.map((item) => (
            <SidebarItem key={item.to} to={item.to} end={item.end} icon={<item.icon />}>
              {item.label}
            </SidebarItem>
          ))}
        </SidebarSection>

        <SidebarSection label="Workspace">
          {WORKSPACE_NAV.map((item) => (
            <SidebarItem key={item.to} to={item.to} icon={<item.icon />}>
              {item.label}
            </SidebarItem>
          ))}

          <NotificationsMenu placement="right" trigger={<SidebarButtonItem icon={<Bell />}>Notifications</SidebarButtonItem>} />
        </SidebarSection>

        {!collapsed && chats.length > 0 && (
          <SidebarSection label="Chats">
            <ul className="flex flex-col gap-0.5">
              {chats.map((chat) => (
                <ChatRow
                  key={chat.id}
                  chat={chat}
                  active={onHome && chat.id === ai.activeId}
                  onOpen={() => openChat(chat.id)}
                  onTogglePin={() => ai.togglePin(chat.id)}
                  onDelete={() => ai.deleteChat(chat.id)}
                />
              ))}
            </ul>
          </SidebarSection>
        )}
      </div>

      <SidebarFooter>
        <SidebarItem to={`${APP_BASE}/settings`} icon={<Settings />}>
          Settings
        </SidebarItem>

        <DropdownMenu>
          <DropdownMenuTrigger>
            <SidebarButtonItem icon={<CircleQuestionMark />}>Help</SidebarButtonItem>
          </DropdownMenuTrigger>
          <DropdownMenuContent width={200} placement="right">
            <DropdownMenuLabel>Help</DropdownMenuLabel>
            <DropdownMenuItem>Documentation</DropdownMenuItem>
            <DropdownMenuItem>Contact support</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ProfileMenu placement="right" trigger={<SidebarButtonItem icon={<User />}>Profile</SidebarButtonItem>} />
      </SidebarFooter>
    </Sidebar>
  )
}

/** One past chat in the sidebar: opens it on Home; pin and delete show on hover or focus. */
function ChatRow({
  chat,
  active,
  onOpen,
  onTogglePin,
  onDelete,
}: {
  chat: AiChat
  active: boolean
  onOpen: () => void
  onTogglePin: () => void
  onDelete: () => void
}) {
  const action =
    'focus-ring rounded-md p-1 text-subtle-foreground transition-fast hover:text-foreground focus-visible:opacity-100'
  return (
    <li
      className={cn(
        'group relative flex items-center rounded-[10px] pl-[0.67rem] pr-1 transition-fast',
        active ? 'bg-surface-selected text-foreground' : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground',
      )}
    >
      <button type="button" onClick={onOpen} aria-current={active ? 'page' : undefined} className="focus-ring min-w-0 flex-1 rounded-sm py-[0.4rem] text-left text-[0.8125rem]">
        <span className="block truncate">{chat.title}</span>
      </button>
      <span className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label={chat.pinned ? `Unpin "${chat.title}"` : `Pin "${chat.title}"`}
          onClick={onTogglePin}
          className={cn(action, chat.pinned ? 'text-foreground' : 'opacity-0 group-hover:opacity-100')}
        >
          <Pin className={cn('size-3.5', chat.pinned && 'fill-current')} />
        </button>
        <button type="button" aria-label={`Delete "${chat.title}"`} onClick={onDelete} className={cn(action, 'opacity-0 hover:text-danger group-hover:opacity-100')}>
          <Trash2 className="size-3.5" />
        </button>
      </span>
    </li>
  )
}
