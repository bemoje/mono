/**
 * The runs of sub agents: each agent's dispatch, join and reports tied together. Pure.
 *
 * - A join and the reports of the same agent's ID are one run.
 * - A dispatch has no ID. It is the run of the newest join after it, of the same work or task, that kept its description
 *   (`agent-joined` keeps it trimmed and cut to `DESCRIPTION_MAX_LENGTH`); a join that kept none, of its role.
 * - The reports of an agent that never joined answer the oldest dispatch before them, of the same work or task and of their
 *   kind of agent (one with no kind is of any), each dispatch once.
 * - A dispatch nothing answers is a run of its own.
 */
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import { DESCRIPTION_MAX_LENGTH } from '../../../src/agents/agentHookEvents'

type Dispatch = SiteEventOf<'agent-dispatched'>
type Join = SiteEventOf<'agent-joined'>
type Report = SiteEventOf<'agent-reported'>

/** The events of one agent's run; a dispatch alone, or reports alone, are a run too. */
export type RunEvents = {
  readonly dispatched?: Dispatch
  readonly joined?: Join
  readonly reports: readonly Report[]
}

/** As `agent-joined` names an agent of a work that names no role, and an agent of a task. */
const DEFAULT_ROLE = 'agent'

/** Every run, its join's first, then of reports with no join, then of a dispatch alone; each in the events' order. */
export function agentRunsOf(events: readonly SiteEvent[]): RunEvents[] {
  const dispatches = events.filter((event): event is Dispatch => {
    return event.type === 'agent-dispatched'
  })
  const reports = events.filter((event): event is Report => {
    return event.type === 'agent-reported'
  })
  const ofJoins = matchDispatchesToJoins(joinsOf(events), dispatches).map(({ join, dispatched }) => {
    return { ...(dispatched ? { dispatched } : {}), joined: join, reports: reportsOfAgent(reports, join.agent) }
  })
  const ofReports = runsOfUnjoinedReports(
    reportsByAgentWithNoJoin(reports, joinedAgentIds(ofJoins)),
    dispatchesNotIn(dispatches, ofJoins)
  )
  return [...ofJoins, ...ofReports, ...unansweredDispatches(dispatches, [...ofJoins, ...ofReports])]
}

function joinsOf(events: readonly SiteEvent[]): Join[] {
  return events.filter((event): event is Join => {
    return event.type === 'agent-joined' && Boolean(event.agent)
  })
}

/** Each join with the newest dispatch before it that is its, and that no join before took. */
function matchDispatchesToJoins(
  joins: readonly Join[],
  dispatches: readonly Dispatch[]
): { readonly join: Join; readonly dispatched?: Dispatch }[] {
  const taken = new Set<string>()
  return joins.map((join) => {
    const dispatched = dispatches.findLast((dispatch) => {
      return !taken.has(dispatch.id) && dispatchMatching(join)(dispatch)
    })
    if (!dispatched) {
      return { join }
    }
    taken.add(dispatched.id)
    return { join, dispatched }
  })
}

function dispatchMatching(join: Join): (dispatch: Dispatch) => boolean {
  // A join of a work or a task keeps the description as `what`; a join of neither keeps it as its role
  const kept = ownerOf(join) ? join.what : join.role
  return (dispatch) => {
    const isOfJoin = kept ? dispatchText(dispatch) === kept : (dispatch.role ?? DEFAULT_ROLE) === join.role
    return dispatch.at <= join.at && isSameOwner(dispatch, join) && isOfJoin
  }
}

/** The description of a dispatch as its join keeps it. */
function dispatchText(dispatch: Dispatch): string {
  return dispatch.what.trim().slice(0, DESCRIPTION_MAX_LENGTH)
}

/** The handle of the work or task an event is of. */
function ownerOf(event: SiteEvent): string | undefined {
  return event.work ?? event.task
}

function isSameOwner(a: SiteEvent, b: SiteEvent): boolean {
  return (ownerOf(a) ?? '') === (ownerOf(b) ?? '')
}

function reportsOfAgent(reports: readonly Report[], agent: string | undefined): Report[] {
  return reports.filter((report) => {
    return report.agent === agent
  })
}

function joinedAgentIds(runs: readonly RunEvents[]): Set<string | undefined> {
  return new Set(
    runs.map((run) => {
      return run.joined?.agent
    })
  )
}

/** The reports of each agent that never joined, in the order of its first; a report with no agent is one alone. */
function reportsByAgentWithNoJoin(
  reports: readonly Report[],
  joined: ReadonlySet<string | undefined>
): Report[][] {
  const byAgent = new Map<string, Report[]>()
  for (const report of reports) {
    if (report.agent && joined.has(report.agent)) {
      continue
    }
    const key = report.agent ?? report.id
    byAgent.set(key, [...(byAgent.get(key) ?? []), report])
  }
  return [...byAgent.values()]
}

function dispatchesNotIn(dispatches: readonly Dispatch[], runs: readonly RunEvents[]): Dispatch[] {
  const taken = new Set(
    runs.map((run) => {
      return run.dispatched?.id
    })
  )
  return dispatches.filter((dispatch) => {
    return !taken.has(dispatch.id)
  })
}

/** Each agent's reports with the oldest dispatch before its first that they answer, each dispatch once. */
function runsOfUnjoinedReports(groups: readonly Report[][], dispatches: readonly Dispatch[]): RunEvents[] {
  const taken = new Set<string>()
  return groups.map((reports) => {
    const first = reports[0]
    const dispatched = dispatches.find((dispatch) => {
      return !taken.has(dispatch.id) && first !== undefined && isAnsweredBy(dispatch, first)
    })
    if (!dispatched) {
      return { reports }
    }
    taken.add(dispatched.id)
    return { dispatched, reports }
  })
}

function isAnsweredBy(dispatch: Dispatch, report: Report): boolean {
  const isOfItsKind = !dispatch.kind || !report.kind || dispatch.kind === report.kind
  return dispatch.at <= report.at && isSameOwner(dispatch, report) && isOfItsKind
}

function unansweredDispatches(dispatches: readonly Dispatch[], runs: readonly RunEvents[]): RunEvents[] {
  return dispatchesNotIn(dispatches, runs).map((dispatched) => {
    return { dispatched, reports: [] }
  })
}
