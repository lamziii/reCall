import { useMemo } from 'react'
import { SquarePen } from 'lucide-react'
import { Link, useNavigate } from '@/lib/router-compat'
import { Button } from '@/components/ui/button'
import { RecallAiThread } from '@/components/ai/recall-ai-thread'
import { ChatComposer, ChatStarters, buildStarters, type ChatStarter, type HomeRecording } from '@/components/home'
import { PixelPool } from '@/views/public/pixel/pixel-pool'
import { useHomeDashboardData, type HomeDashboardState } from '@/data/home/use-home-dashboard-data'
import { greetingForHour } from '@/data/home/format'
import { useAuth } from '@/lib/auth/auth-context'
import { useRecallAiStore } from '@/lib/ai/recall-ai-provider'
import type { ChatMessage, StreamState } from '@/lib/ai/types'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { formatStamp } from '@/data/active-session/notes-doc'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspacePlan } from '@/data/live/use-workspace-plan'
import { useMonthlyUsageMinutes } from '@/data/live/use-monthly-usage'
import { PLANS } from '@/data/plans'
import { useRecallPreferences } from '@/settings/settings-context'

/**
 * Home is Recall AI. A new chat opens on one big box (ask, or record a meeting) with starters built
 * from your real meetings; once you ask, the page is the conversation. Past chats live in the
 * sidebar. Everything else (sessions, tasks, projects) has its own page.
 */
export function AppHomePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { preferences } = useRecallPreferences()
  const { state } = useHomeDashboardData()
  const ai = useRecallAiStore()
  const session = useActiveSession()
  const plan = useWorkspacePlan()
  const usedMinutes = useMonthlyUsageMinutes()
  const overLimit = usedMinutes >= PLANS[plan].maxHoursPerMonth * 60

  const firstName = (user?.name || user?.email?.split('@')[0] || '').split(' ')[0]
  const greeting = greetingForHour(new Date().getHours())
  const heading = preferences.personalization.greeting === 'personalized' && firstName ? `${greeting}, ${firstName}` : greeting
  const quickActions = new Set(preferences.productivity.quickActions.filter((a) => a.enabled).map((a) => a.id))
  const starters = useMemo(() => buildStarters(state), [state])
  const busy = ai.state === 'connecting' || ai.state === 'streaming'

  function record() {
    // A meeting already running: back to its notes. Otherwise the record page starts at once (live)
    // or shows the demo recorder.
    if (session.isActive) navigate('/app/record')
    else navigate(isLiveMode ? '/app/record?start=1' : '/app/record')
  }
  const openImport = () => navigate('/app/record?import=1')

  function pick(starter: ChatStarter) {
    if (starter.action === 'record') record()
    else if (starter.action === 'import') openImport()
    else ai.send(starter.text, starter.focus)
  }

  const recording: HomeRecording = { live: session.isActive, paused: session.isPaused, elapsedLabel: formatStamp(session.elapsedSeconds) }
  const onRecord = quickActions.has('new-recording') ? record : undefined

  if (ai.messages.length > 0) {
    const title = ai.chats.find((c) => c.id === ai.activeId)?.title ?? ai.messages.find((m) => m.role === 'user')?.content ?? 'New chat'
    return (
      <HomeConversation
        title={title}
        messages={ai.messages}
        state={ai.state}
        onSend={(text) => ai.send(text)}
        onStop={ai.stop}
        onRetry={ai.retry}
        onNewChat={ai.newChat}
        busy={busy}
        onRecord={onRecord}
        recording={recording}
      />
    )
  }

  return (
    <HomeStart
      heading={heading}
      dataState={state}
      starters={starters}
      onPick={pick}
      onSend={(text) => ai.send(text)}
      onStop={ai.stop}
      busy={busy}
      onRecord={onRecord}
      onImport={quickActions.has('upload-transcript') ? openImport : undefined}
      recording={recording}
      limit={overLimit ? { hours: PLANS[plan].maxHoursPerMonth, planLabel: PLANS[plan].label } : null}
    />
  )
}

interface ComposerProps {
  onSend: (text: string) => void
  onStop: () => void
  busy: boolean
  onRecord?: () => void
  recording: HomeRecording
}

/** A new chat: greeting, the big composer, and starters. Plain props, so it can be previewed. */
export function HomeStart({
  heading,
  dataState,
  starters,
  onPick,
  onImport,
  limit,
  ...composer
}: ComposerProps & {
  heading: string
  dataState: HomeDashboardState
  starters: ChatStarter[]
  onPick: (starter: ChatStarter) => void
  onImport?: () => void
  /** Set when this month's recording hours are used up. */
  limit: { hours: number; planLabel: string } | null
}) {
  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col">
      {/* Recall's pixel light rising behind the page: the one brand moment in the app. Dark theme only;
          the light is graded for a dark ground. */}
      <PixelPool
        shape="rise"
        strength={0.38}
        span={1.3}
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[clamp(5rem,20vh,11rem)] w-full [html[data-theme=light]_&]:hidden"
      />

      <div className="mx-auto flex w-full max-w-[46rem] flex-1 flex-col justify-center px-4 pb-16 pt-10 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-balance text-[clamp(1.75rem,1.35rem+1.5vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">
            {heading}
          </h1>
          <p className="mt-2.5 text-body text-muted-foreground">Ask anything about your meetings, or record a new one.</p>
        </div>

        <ChatComposer
          variant="hero"
          className="mt-8"
          onSend={composer.onSend}
          onStop={composer.onStop}
          streaming={composer.busy}
          onRecord={composer.onRecord}
          onImport={onImport}
          recording={composer.recording}
          recordDisabled={limit !== null && !composer.recording.live}
        />

        {limit && !composer.recording.live && (
          <p className="mt-3 px-1 text-small text-muted-foreground">
            You've used all {limit.hours} hours on {limit.planLabel} this month.{' '}
            <Link to="/app/settings/plan" className="focus-ring rounded-sm font-medium text-foreground underline-offset-4 hover:underline">
              See plans
            </Link>
          </p>
        )}

        {dataState.status !== 'error' && <ChatStarters className="mt-10" state={dataState.status} starters={starters} onPick={onPick} />}
      </div>
    </div>
  )
}

/** An open chat: the thread with the composer docked under it. */
export function HomeConversation({
  title,
  messages,
  state,
  onRetry,
  onNewChat,
  ...composer
}: ComposerProps & {
  title: string
  messages: ChatMessage[]
  state: StreamState
  onRetry: () => void
  onNewChat: () => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pt-3">
        <h1 className="min-w-0 flex-1 truncate text-small font-medium text-muted-foreground">{title}</h1>
        <Button variant="ghost" size="sm" leftIcon={<SquarePen />} onClick={onNewChat}>
          New chat
        </Button>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <RecallAiThread messages={messages} state={state} entityType={null} onPick={composer.onSend} onRetry={onRetry} />
        <ChatComposer
          variant="docked"
          onSend={composer.onSend}
          onStop={composer.onStop}
          streaming={composer.busy}
          onRecord={composer.onRecord}
          recording={composer.recording}
        />
      </div>
    </div>
  )
}
