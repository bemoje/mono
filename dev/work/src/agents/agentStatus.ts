import type { ShownStep } from './agentSteps'
import type { WrittenEvent } from '../events/writtenEvent'
import { minutesToMs } from '@bemoje/date/minutesToMs'

/** The role of an agent whose brief names no role. */
export const DEFAULT_ROLE = 'agent'
// A sign of life this long after an agent's last report is its own work again:
// it was sent on (or woken by its own background work) after it stopped. Less
// is the last tool call's hook landing after the report: they run async
const RESUMED_AFTER_MS = minutesToMs(2)
/**
 * An agent with no sign of life for this long is no longer running: a tool call lasts 10 minutes at most, and an agent
 * that waits on its own background work has reported.
 */
export const SILENT_END_MS = minutesToMs(30)
// The kinds of start of a session that nothing run in it before outlives. A
// compact is none: the session goes on
const STARTS_ANEW: ReadonlySet<string> = new Set(['startup', 'resume'])

/** Running; reported (its last report is its last word); or ended without a report. */
export type AgentState = 'running' | 'reported' | 'ended'

export type AgentStatus = {
  readonly id: string
  readonly role: string
  /** What it was sent to do: the description of its dispatch. */
  readonly what?: string
  /** The model the call that started it named. */
  readonly model?: string
  readonly joinedAt: string
  /** Its last sign of life (ISO): when its activity was last written, else when it joined. */
  readonly lastSignAt: string
  /** Its worktree, from the main checkout, while that directory is there; none for one in the main checkout. */
  readonly worktree?: string
  readonly reportedAt?: string
  /** When its start hook last ran: at its first start, and again each time it is sent on. */
  readonly startedAt?: string
  /** When the session it is of last started anew, by a start or a resume. */
  readonly sessionStartedAt?: string
  /** What it reported: the first of its last message. */
  readonly did?: string
  /** The step that runs now, of a running one. */
  readonly step?: ShownStep
}

/** The last activity written of an agent, as its status needs it: when, and its worktree while it is there. */
export type LastSignOfLife = (
  agent: string
) => (Pick<AgentStatus, 'worktree' | 'startedAt'> & { readonly at: string }) | undefined

/**
 * The state of an agent at `now`. Time decides it, here alone:
 *
 * - An agent is running from its join until a report of it comes.
 * - One with no report and no sign of life for too long, or whose session
 *   started anew since its last sign, has ended without a report. A new sign
 *   makes it running again.
 * - A start after its report, or a sign of life well after it, is its own work
 *   again: it was sent on, and no event says so. Fallen silent again, it is
 *   reported again.
 */
export function agentStateAt(
  agent: Pick<AgentStatus, 'lastSignAt' | 'reportedAt' | 'startedAt' | 'sessionStartedAt'>,
  /** Milliseconds since 1970. */
  now: number
): AgentState {
  const signMs = Date.parse(agent.lastSignAt)
  const isCutOff = agent.sessionStartedAt !== undefined && agent.sessionStartedAt > agent.lastSignAt
  const isGone = isCutOff || now - signMs > SILENT_END_MS
  if (agent.reportedAt === undefined) {
    return isGone ? 'ended' : 'running'
  }
  const isStartedSince = agent.startedAt !== undefined && agent.startedAt > agent.reportedAt
  const isSentOn = isStartedSince || signMs - Date.parse(agent.reportedAt) > RESUMED_AFTER_MS
  return isSentOn && !isGone ? 'running' : 'reported'
}

/**
 * The agents of a work or a task, by its handle, by their `agent-joined` events, with their last report and sign of
 * life.
 */
export function agentsOf(
  events: readonly WrittenEvent[],
  handle: string,
  lastSignOfLife: LastSignOfLife = noSignOfLife
): AgentStatus[] {
  return agentsJoined(events, lastSignOfLife, (join) => {
    return join.work === handle || join.task === handle
  })
}

/** Every agent that joined, of a work, a task or neither. */
export function allAgentsOf(
  events: readonly WrittenEvent[],
  lastSignOfLife: LastSignOfLife = noSignOfLife
): AgentStatus[] {
  return agentsJoined(events, lastSignOfLife, () => {
    return true
  })
}

/** An agent as it is named in a sentence: its role and its ID, the ID alone with no role of its own. */
export function agentName({ id, role }: Pick<AgentStatus, 'id' | 'role'>): string {
  return role === DEFAULT_ROLE ? id : `${role} ${id}`
}

/** The agents of no work and no task, lookups: as those of a work, each with its description for a role. */
export function agentsOfNoWork(
  events: readonly WrittenEvent[],
  lastSignOfLife: LastSignOfLife = noSignOfLife
): AgentStatus[] {
  return agentsJoined(events, lastSignOfLife, (join) => {
    return join.work === undefined && join.task === undefined
  })
}

type Join = Extract<WrittenEvent, { readonly type: 'agent-joined' }>

function agentsJoined(
  events: readonly WrittenEvent[],
  lastSignOfLife: LastSignOfLife,
  isAsked: (join: Join) => boolean
): AgentStatus[] {
  const joins = events.filter((event): event is Join => {
    return event.type === 'agent-joined' && Boolean(event.agent) && isAsked(event as Join)
  })
  if (joins.length === 0) {
    return []
  }
  // Read once for all of them: the events are many
  const reports = lastReportOfAgents(events)
  const startsAnew = lastStartAnewOfSessions(events)
  return joins.map((join) => {
    // It has one: it was filtered by that
    const agent = join.agent!
    // Anywhere in the events: a foreground agent's join is recorded after its
    // report, as the hook after the call runs later than the one at its stop
    const report = reports.get(agent)
    const live = lastSignOfLife(agent)
    const sessionStartedAt = join.session === undefined ? undefined : startsAnew.get(join.session)
    return {
      id: agent,
      role: join.role,
      ...(join.what ? { what: join.what } : {}),
      ...(join.model ? { model: join.model } : {}),
      joinedAt: join.at,
      lastSignAt: live?.at ?? join.at,
      ...(live?.worktree ? { worktree: live.worktree } : {}),
      ...(live?.startedAt ? { startedAt: live.startedAt } : {}),
      ...(report ? { reportedAt: report.at, did: report.did } : {}),
      ...(sessionStartedAt ? { sessionStartedAt } : {}),
    }
  })
}

type Report = Extract<WrittenEvent, { readonly type: 'agent-reported' }>

function lastReportOfAgents(events: readonly WrittenEvent[]): Map<string, Report> {
  const reports = new Map<string, Report>()
  for (const event of events) {
    if (event.type === 'agent-reported' && event.agent) {
      reports.set(event.agent, event)
    }
  }
  return reports
}

// When each session last started anew
function lastStartAnewOfSessions(events: readonly WrittenEvent[]): Map<string, string> {
  const starts = new Map<string, string>()
  for (const event of events) {
    if (event.type === 'session-started' && STARTS_ANEW.has(event.how) && event.session !== undefined) {
      starts.set(event.session, event.at)
    }
  }
  return starts
}

// No agent has any activity written: only the events say what each did
function noSignOfLife(): undefined {
  return
}
