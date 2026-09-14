import type { ReactElement } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { Bell, LogOut, Settings } from '@/components/icons'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import type { Placement } from '@/lib/utils'
import { useAuth } from '@/lib/auth/auth-context'
import { APP_BASE } from './nav-config'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { useToast } from '@/components/feedback'

export interface ProfileMenuProps {
  trigger: ReactElement<Record<string, unknown>>
  placement?: Placement
}

/** Shared account menu — same items whether opened from the sidebar footer or the topbar. */
export function ProfileMenu({ trigger, placement = 'bottom-end' }: ProfileMenuProps) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const session = useActiveSession()
  const { toast } = useToast()

  async function handleLogout() {
    if (session.isActive || session.hasPendingAudio) {
      toast({ title: 'Save your recording first', description: 'End and save the recording before logging out.', variant: 'warning' })
      return
    }
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      toast({ title: 'Could not log out', description: 'Check your connection and try again.', variant: 'danger' })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent width={200} placement={placement}>
        <DropdownMenuItem icon={<Bell />} onSelect={() => navigate(`${APP_BASE}/notifications`)}>
          Notifications
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Settings />} onSelect={() => navigate(`${APP_BASE}/settings/appearance`)}>
          Appearance
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Settings />} onSelect={() => navigate(`${APP_BASE}/settings`)}>
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<LogOut />} danger onSelect={handleLogout}>
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
