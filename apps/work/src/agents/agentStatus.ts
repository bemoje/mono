/**
 * Which agents are running, and how each ended. Time decides it, here alone (`agentStateAt`), for the status, what
 * needs attention and the site:
 *
 * - An agent is running from its `agent-joined` until an `agent-reported` of it comes: its report.
 * - One with no report and no sign of life for `SILENT_END_MS` has ended without a report. Its sign of life is its row
 *   of the table `live` (../database/liveTable.ts), else its join. A new sign makes it running again.
 * - A sign of life well after its report is its own work again: it was sent on, and no event says so. Fallen silent
 *   again, it is reported again.
 */
import type { WrittenEvent } from '../events/writtenEvent'
import { minutesToMs } from '@bemoje/date/minutesToMs'

/**
 * A sign of life this long after an agent's last report is its own work again: it was sent on (or woken by its own
 * background work) after it stopped. Less is the last tool call's hook landing after the report: they run async.
 */
const RESUMED_AFTER_MS = minutesToMs(2)
/**
 * An agent with no sign of life for this long is no longer running: a tool call lasts 10 minutes at most, and an agent
 * that waits on its own background work has reported.
 */
export const SILENT_END_MS = minutesToMs(30)

/** Running; reported (its last report is its last word); or ended without a report. */
export type AgentState = 'running' | 'reported' | 'ended'

export type AgentStatus = {
  readonly id: string
  readonly role: string
  /** What it was sent to do: the description of its dispatch. */
  readonly what?: string
  readonly joinedAt: string
  /** Its last sign of life (ISO): when its row of `live` was last written, else when it joined. */
  readonly lastSignAt: string
  /** Its worktree, from the main checkout, while that folder is there; none for one in the main checkout. */
  readonly worktree?: string
  readonly reportedAt?: string
  /** What it reported: the first of its last message. */
  readonly did?: string
}

/** An agent's row of `live`, as `agentsOfWork` needs it: when it was written, and its worktree while it is there. */
export type LastSignOfLife = (
  agent: string
) => (Pick<AgentStatus, 'worktree'> & { readonly at: string }) | undefined

/**
 * The state of an agent at `now`: as the module's head says.
 *
 * @param now - Milliseconds since 1970.
 */
export function agentStateAt(agent: Pick<AgentStatus, 'lastSignAt' | 'reportedAt'>, now: number): AgentState {
  const signMs = Date.parse(agent.lastSignAt)
  const isSilent = now - signMs > SILENT_END_MS
  if (agent.reportedAt === undefined) {
    return isSilent ? 'ended' : 'running'
  }
  const isSentOn = signMs - Date.parse(agent.reportedAt) > RESUMED_AFTER_MS
  return isSentOn && !isSilent ? 'running' : 'reported'
}

/** The agents of a work, by its `agent-joined` events, with their last report and sign of life. */
export function agentsOfWork(
  events: readonly WrittenEvent[],
  handle: string,
  lastSignOfLife: LastSignOfLife = noSignOfLife
): AgentStatus[] {
  return agentsJoinedTo(events, handle, lastSignOfLife)
}

/** No agent has a row of `live`: only the events say what each did. */
function noSignOfLife(): undefined {
  return
}

/** The agents whose brief named no work, as `agentsOfWork` gives those of a work. */
export function agentsWithNoWork(events: readonly WrittenEvent[], lastSignOfLife: LastSignOfLife): AgentStatus[] {
  return agentsJoinedTo(events, undefined, lastSignOfLife)
}

function agentsJoinedTo(
  events: readonly WrittenEvent[],
  handle: string | undefined,
  lastSignOfLife: LastSignOfLife
): AgentStatus[] {
  return events.flatMap((event) => {
    if (event.type !== 'agent-joined' || event.work !== handle || !event.agent) {
      return []
    }
    // Anywhere in the events: a foreground agent's PostToolUse (agent-joined) comes after its SubagentStop
    const report = events.findLast((other) => {
      return other.type === 'agent-reported' && other.agent === event.agent
    })
    const live = lastSignOfLife(event.agent)
    return [
      {
        id: event.agent,
        role: event.role,
        ...(event.what ? { what: event.what } : {}),
        joinedAt: event.at,
        lastSignAt: live?.at ?? event.at,
        ...(live?.worktree ? { worktree: live.worktree } : {}),
        ...(report?.type === 'agent-reported' ? { reportedAt: report.at, did: report.did } : {}),
      },
    ]
  })
}
