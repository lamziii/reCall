import { BetaBadge } from '@/components/beta/beta-notice'
import { useTutorial } from '@/lib/onboarding/use-tutorial'
import { useNavigate } from '@/lib/router-compat'
import { Bell, BellSolid, CircleQuestionMark, CircleQuestionMarkSolid, Settings, SettingsSolid, User, UserSolid } from '@/components/icons'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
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
import { useRecallPreferences } from '@/settings'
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
  const tutorial = useTutorial()
  const workspaceName = useWorkspaceName()
  const { user } = useAuth()
  // Sidebar icon-style preference: outline shows the pack's line icons, filled/duotone the solid ones.
  const { preferences } = useRecallPreferences()
  const solid = preferences.appearance.sidebarIconStyle !== 'outline'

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
        <SidebarSection label="Main">
          {MAIN_NAV.map((item) => {
            const Icon = solid ? item.iconSolid : item.icon
            return (
              <SidebarItem key={item.to} to={item.to} end={item.end} icon={<Icon />}>
                {item.label}{!collapsed && ['Recall AI', 'People', 'Teams', 'Reviews', 'Usage'].includes(item.label) && <span className="ml-2"><BetaBadge /></span>}
              </SidebarItem>
            )
          })}
        </SidebarSection>

        <SidebarSection label="Workspace">
          {WORKSPACE_NAV.map((item) => {
            const Icon = solid ? item.iconSolid : item.icon
            return (
              <SidebarItem key={item.to} to={item.to} icon={<Icon />}>
                {item.label}{!collapsed && ['Recall AI', 'People', 'Teams', 'Reviews', 'Usage'].includes(item.label) && <span className="ml-2"><BetaBadge /></span>}
              </SidebarItem>
            )
          })}

          <NotificationsMenu placement="right" trigger={<SidebarButtonItem icon={solid ? <BellSolid /> : <Bell />}>Notifications</SidebarButtonItem>} />
        </SidebarSection>
      </div>

      <SidebarFooter>
        <SidebarItem to={`${APP_BASE}/settings`} icon={solid ? <SettingsSolid /> : <Settings />}>
          Settings
        </SidebarItem>

        <DropdownMenu>
          <DropdownMenuTrigger>
            <SidebarButtonItem icon={solid ? <CircleQuestionMarkSolid /> : <CircleQuestionMark />}>Help</SidebarButtonItem>
          </DropdownMenuTrigger>
          <DropdownMenuContent width={200} placement="right">
            <DropdownMenuLabel>Help</DropdownMenuLabel>
            <DropdownMenuItem onSelect={tutorial.replay}>Replay guided tour</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/#beta')}>About this beta</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ProfileMenu placement="right" trigger={<SidebarButtonItem icon={solid ? <UserSolid /> : <User />}>Profile</SidebarButtonItem>} />
      </SidebarFooter>
    </Sidebar>
  )
}
