import { useState, type FormEvent } from 'react'
import { User, Users, type LucideIcon } from 'lucide-react'
import { useNavigate } from '@/lib/router-compat'
import { useToast } from '@/components/feedback'
import { useAuth } from '@/lib/auth/auth-context'
import type { AuthUser } from '@/lib/auth/auth-service'
import { cn } from '@/lib/utils'
import { TRIAL_DAYS, type PlanTier } from '@/data/plans'
import { completeOnboarding, type AuthProvider, type OnboardingWorkspaceFields } from '@/data/live/onboarding'
import { updatePersonalInfo } from '@/data/live/user-settings'
import { PublicActionButton } from '@/views/public/ui'
import { AuthField, AuthShell, FormAlert } from '@/views/public/auth-shell'
import { detectRegionalDefaults } from './regional'
import { languageLabel } from './options'
import { hasErrors } from './validation'

const USES: { plan: PlanTier; icon: LucideIcon; title: string; detail: string }[] = [
  { plan: 'pro', icon: User, title: 'Just me', detail: 'For your own meetings' },
  { plan: 'teams', icon: Users, title: 'With my team', detail: 'One shared workspace' },
]

/** A plan chosen on /plans ("Start free trial" → /onboarding?plan=teams) pre-selects the answer. */
function planFromUrl(): PlanTier | null {
  if (typeof window === 'undefined') return null
  const plan = new URLSearchParams(window.location.search).get('plan')
  return plan === 'pro' || plan === 'teams' ? plan : null
}

/** The workspace bootstrap names a new workspace "<name>'s Workspace"; anything else was chosen. */
function chosenWorkspaceName(workspace: OnboardingWorkspaceFields | null): string {
  const name = workspace?.name?.trim() ?? ''
  return /'s Workspace$/.test(name) ? '' : name
}

interface FieldErrors {
  name?: string
  team?: string
}

/**
 * Sign-up, screen 2 — the only questions Recall needs: what to call you, and whether this is for you
 * or a team (which picks Recall Pro or Recall Teams, and names a team's workspace). Language,
 * country, timezone and date/time formats are detected from the browser and saved quietly; they can
 * all be changed in Settings. Finishing marks onboarding complete and opens the app.
 */
export function WelcomeScreen({
  user,
  workspaceId,
  provider,
  workspace,
}: {
  user: AuthUser
  workspaceId: string
  provider: AuthProvider
  workspace: OnboardingWorkspaceFields | null
}) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { refreshUser, signOut } = useAuth()

  // Google gives us a real name. An email sign-up has none yet (user.name would be the email's prefix).
  const initialName = provider === 'google' ? user.name : ''
  const initialPlan: PlanTier = planFromUrl() ?? (workspace?.plan === 'teams' ? 'teams' : 'pro')
  const [name, setName] = useState(initialName)
  const [plan, setPlan] = useState<PlanTier>(initialPlan)
  const [teamName, setTeamName] = useState(() => {
    const chosen = chosenWorkspaceName(workspace)
    const first = initialName.trim().split(/\s+/)[0]
    return chosen || (initialPlan === 'teams' && first ? `${first}'s team` : '')
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function choose(next: PlanTier) {
    setPlan(next)
    setErrors((current) => ({ ...current, team: undefined }))
    const first = name.trim().split(/\s+/)[0]
    if (next === 'teams' && !teamName.trim() && first) setTeamName(`${first}'s team`)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const next: FieldErrors = {}
    if (!name.trim()) next.name = 'Tell us what to call you.'
    if (plan === 'teams' && !teamName.trim()) next.team = 'Give your workspace a name.'
    setErrors(next)
    if (hasErrors(next)) return

    setSaving(true)
    setError(null)
    const [firstName = '', ...rest] = name.trim().split(/\s+/)
    const regional = detectRegionalDefaults()
    try {
      // Sets the Firebase display name too, so the sidebar and avatar show it straight away.
      await updatePersonalInfo({ uid: user.id, firstName, lastName: rest.join(' ') })
      await completeOnboarding({
        uid: user.id,
        workspaceId,
        finalStep: 2,
        profile: {
          auth_provider: provider,
          preferred_language: regional.language,
          language_label: languageLabel(regional.language),
          country_code: regional.country || null,
          timezone: regional.timezone || null,
          date_format: regional.dateFormat,
          time_format: regional.timeFormat,
        },
        workspace: { plan, name: plan === 'teams' ? teamName.trim() : `${firstName}'s Workspace` },
      })
      await refreshUser()
      toast({ title: `Welcome to Recall, ${firstName}.`, variant: 'success' })
      navigate('/app', { replace: true })
    } catch {
      setSaving(false)
      setError("Couldn't finish setting up. Check your connection and try again.")
    }
  }

  return (
    <AuthShell
      title="Welcome to Recall."
      subtitle="Two quick things and you're in"
      below={
        <>
          Signed in as <span className="text-[var(--l-mute)]">{user.email}</span>.{' '}
          <button
            type="button"
            className="l-underline rounded-sm font-medium text-[var(--l-paper)] disabled:opacity-60"
            onClick={() => void signOut()}
            disabled={saving}
          >
            Use another account
          </button>
        </>
      }
    >
      {error && <FormAlert>{error}</FormAlert>}

      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        <AuthField
          label="What should we call you?"
          autoComplete="name"
          placeholder="Your full name"
          required
          autoFocus={!initialName}
          error={errors.name}
          value={name}
          disabled={saving}
          onChange={(e) => {
            setName(e.target.value)
            setErrors((current) => ({ ...current, name: undefined }))
          }}
        />

        <fieldset className="flex flex-col gap-2" disabled={saving}>
          <legend className="mb-2 text-[14px] font-medium text-[var(--l-paper)]">How will you use Recall?</legend>
          <div className="grid grid-cols-2 gap-3">
            {USES.map(({ plan: value, icon: Icon, title, detail }) => {
              const checked = plan === value
              return (
                <label key={value} className="l-option cursor-pointer">
                  <input type="radio" name="use" value={value} checked={checked} onChange={() => choose(value)} className="sr-only" />
                  <Icon aria-hidden strokeWidth={1.75} className={cn('mb-2 size-[18px]', checked ? 'text-[var(--l-blue)]' : 'text-[var(--l-soft)]')} />
                  <span className="text-[15px] font-medium leading-tight">{title}</span>
                  <span className="text-[13px] leading-snug text-[var(--l-soft)]">{detail}</span>
                </label>
              )
            })}
          </div>
          <p className="text-[13px] text-[var(--l-soft)]">Either way, your first {TRIAL_DAYS} days are free. No card required.</p>
        </fieldset>

        {plan === 'teams' && (
          <AuthField
            label="Workspace name"
            autoComplete="organization"
            placeholder="Acme Inc."
            required
            error={errors.team}
            value={teamName}
            disabled={saving}
            onChange={(e) => {
              setTeamName(e.target.value)
              setErrors((current) => ({ ...current, team: undefined }))
            }}
          />
        )}

        <PublicActionButton type="submit" size="lg" className="mt-1 h-[46px] w-full text-[15px]" loading={saving} arrow>
          {saving ? 'Setting up…' : 'Start using Recall'}
        </PublicActionButton>
      </form>
    </AuthShell>
  )
}
