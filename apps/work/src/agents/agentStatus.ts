/**
 * Which agents are at work. An agent is at work while an `agent-joined` of it has no `agent-reported` after it, or when
 * the hook around its tool calls saw it at work after its last report (the table `live`, ../database/liveTable.ts): it
 * was sent on, and no event says so.
 */
import type { WorkEvent } from '../events/workEvent'

/**
 * A sign of life this long after an agent's last report is its own work again: it was sent on (or woken by its own
 * background work) after it stopped. Less is the last tool call's hook landing after the report: they run async.
 */
const RESUMED_AFTER_MS = 2 * 60_000
/** An agent dispatched with no piece is counted this long after its dispatch. */
const NO_PIECE_COUNTED_MS = 24 * 60 * 60_000

export type AgentStatus = {
  readonly id: string
  readonly role: string
  /** What it was sent to do: the description of its dispatch. */
  readonly what?: string
  readonly reported: boolean
  readonly joinedAt: string
  readonly reportedAt?: string
  /** What it reported: the first of its last message. */
  readonly did?: string
}

/** When the hook around an agent's tool calls last saved its row (ISO), or none. */
type LastSignOfLife = (agent: string) => string | undefined

/**
 * The agents of a piece, by its `agent-joined` events, each reported when an `agent-reported` of it came and it shows
 * no sign of life since. Its report is its last: an agent that stops while it waits on work of its own reports at
 * every stop.
 */
export function agentsOfPiece(
  events: readonly WorkEvent[],
  handle: string,
  liveAt: LastSignOfLife = () => {
    return
  }
): AgentStatus[] {
  return agentsJoinedTo(events, handle, liveAt)
}

/** The agents whose brief named no piece, as `agentsOfPiece` gives those of a piece. */
export function agentsWithNoPiece(events: readonly WorkEvent[], liveAt: LastSignOfLife): AgentStatus[] {
  return agentsJoinedTo(events, undefined, liveAt)
}

function agentsJoinedTo(
  events: readonly WorkEvent[],
  handle: string | undefined,
  liveAt: LastSignOfLife
): AgentStatus[] {
  return events.flatMap((event) => {
    if (event.type !== 'agent-joined' || event.work !== handle || !event.agent) {
      return []
    }
    // Anywhere in the events: a foreground agent's PostToolUse (agent-joined) comes after its SubagentStop
    const report = events.findLast((other) => {
      return other.type === 'agent-reported' && other.agent === event.agent
    })
    const live = liveAt(event.agent)
    const isSentOn =
      report !== undefined && live !== undefined && Date.parse(live) - Date.parse(report.at) > RESUMED_AFTER_MS
    return [
      {
        id: event.agent,
        role: event.role,
        ...(event.what ? { what: event.what } : {}),
        reported: report !== undefined && !isSentOn,
        joinedAt: event.at,
        ...(report?.type === 'agent-reported' ? { reportedAt: report.at, did: report.did } : {}),
      },
    ]
  })
}

/**
 * The dispatches of agents with no piece of work that may still be at work: younger than a day, and not answered by a
 * report. A dispatch is recorded before its agent has an ID, so a report answers the oldest dispatch before it that
 * no other report answered and that is of its kind of agent, each agent once.
 *
 * @param now - Milliseconds since 1970.
 */
export function openDispatchesWithNoPiece(events: readonly WorkEvent[], now: number): WorkEvent[] {
  const dispatched = events.filter((event) => {
    return event.type === 'agent-dispatched' && !event.work
  })
  const answered = new Set<WorkEvent>()
  const reportedAgents = new Set<string>()
  for (const report of events) {
    if (report.type !== 'agent-reported' || report.work || !report.agent || reportedAgents.has(report.agent)) {
      continue
    }
    reportedAgents.add(report.agent)
    const dispatch = dispatched.find((one) => {
      const isOfItsKind =
        one.type === 'agent-dispatched' && (!one.kind || !report.kind || one.kind === report.kind)
      return !answered.has(one) && one.at <= report.at && isOfItsKind
    })
    if (dispatch) {
      answered.add(dispatch)
    }
  }
  return dispatched.filter((event) => {
    return !answered.has(event) && now - Date.parse(event.at) < NO_PIECE_COUNTED_MS
  })
}
