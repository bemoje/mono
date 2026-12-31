import type { AgentStatus } from '../agents/agentStatus'
import type { Hold } from '../works/holds'
import type { WorkStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import type { WrittenEvent } from '../events/writtenEvent'
import { SHORT_SHA_LENGTH } from '../works/commits'
import { agentStateAt } from '../agents/agentStatus'
import { dayOf } from '../events/dayOf'
import { daysToMs } from '@bemoje/date/daysToMs'
import { isHoldDue } from '../works/holds'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../works/workStage'
import { questionName } from '../events/questions'
import { worksFrom } from '../works/workOrigins'
import { STATUS_FILE } from '../stateDirectory'

/**
 * One thing someone must do now: who, and what. It is said to its reader and
 * nowhere else: the page shows the owner none of them, but with the work one
 * belongs to.
 */
export type AttentionItem = {
  readonly who: 'lead' | 'owner'
  /** What to do, one line. */
  readonly say: string
  /** The same while the thing is the same: each thing is said once. */
  readonly key: string
  readonly work?: string
  /** The task it is of, when it is of one. */
  readonly task?: string
  /** Lower is more urgent. */
  readonly rank: number
}

// How urgent each kind of item is: lower is more urgent
const RANK_OF_KIND = {
  toStart: 0,
  readyToLand: 1,
  unansweredReport: 1,
  endedWithoutReport: 1,
  commitWithNoSubtask: 2,
  staleCitation: 3,
  longOpen: 4,
  leftOpen: 5,
} as const
// A thing the owner has to settle is said once it is open this long
const LONG_OPEN_AFTER_MS = daysToMs(1)
// What is put off, blocked or found is asked to be looked at again once it has
// been open this long
const LEFT_OPEN_DAYS = 3
const LEFT_OPEN_AFTER_MS = daysToMs(LEFT_OPEN_DAYS)
// An ISO time to the minute, `2026-12-15T20:25` of `2026-12-15T20:25:41.000Z`
const MINUTE_LENGTH = '2026-12-15T20:25'.length
// The most lines one reader is given at a time
const MAX_LINES_PER_READER = 10

// What the hooks record by themselves: no answer to an agent's report
const TYPES_THAT_DO_NOT_ANSWER_A_REPORT: ReadonlySet<WrittenEvent['type']> = new Set([
  'agent-reported',
  // An agent-joined may land after the report it belongs to
  'agent-joined',
  'session-started',
  // A hold puts the answer off
  'held',
  'start-asked',
  'started',
])

// The things left open until someone settles them
const LEFT_OPEN_TYPES: ReadonlySet<WrittenEvent['type']> = new Set(['deferred', 'blocked', 'found'])

/**
 * Everything that needs doing now, by whom, the most urgent first, each thing once. Of a work or a task that is held
 * the lead is told only when to start it.
 */
export function attentionOf(facts: StatusFacts, now: number): AttentionItem[] {
  const openWorks = facts.works.filter((status) => {
    return !status.work.closed
  })
  const items = [
    ...openWorks.flatMap((status) => {
      return [...commitsWithNoSubtaskItems(status), ...readyToLandItems(status)]
    }),
    ...unansweredReportItems(facts, now),
    ...endedWithoutReportItems(facts, now),
    ...staleCitationItems(facts),
    ...longOpenItems(facts, now),
    ...leftOpenItems(facts, now),
  ]
  const held = heldHandles(facts)
  const wanted = items.filter((item) => {
    return item.who === 'owner' || !held.has(item.work ?? item.task ?? '')
  })
  const said = new Set<string>()
  const uniqueItems = [...toStartItems(facts, now), ...wanted].filter((item) => {
    const isNew = !said.has(item.key)
    said.add(item.key)
    return isNew
  })
  return uniqueItems.sort((a, b) => {
    return a.rank - b.rank
  })
}

// The commits of an open work with a definition that name no subtask of it
function commitsWithNoSubtaskItems(status: WorkStatus): AttentionItem[] {
  const work = status.work.handle
  return status.commitsWithNoSubtask.map((commit) => {
    const shortSha = commit.sha.slice(0, SHORT_SHA_LENGTH)
    return {
      who: 'lead',
      say: `commit ${shortSha} ("${commit.subject}") of ${work} has no Subtask: line: place it with yarn work event commit-placed --work ${work} --commit ${shortSha} [--subtask N]`,
      key: `no-subtask:${commit.sha}`,
      work,
      rank: RANK_OF_KIND.commitWithNoSubtask,
    }
  })
}

// An open work whose subtasks are all done: what it owes on its way to be
// landed, said once a stage
function readyToLandItems(status: WorkStatus): AttentionItem[] {
  const work = status.work.handle
  const isEverySubtaskDone =
    status.subtasks.length > 0 &&
    status.subtasks.every((subtask) => {
      return subtask.state === 'done'
    })
  if (!isEverySubtaskDone) {
    return []
  }
  return [
    {
      who: 'lead',
      say: `every subtask of ${work} is done and it is still open; next: ${owedNext(status.stage, work)}`,
      key: `land:${work}:${status.stage.kind}`,
      work,
      rank: RANK_OF_KIND.readyToLand,
    },
  ]
}

// An agent reported, and nothing of its work or task followed: its last report
// alone (an agent that stops while it waits on work of its own reports at every
// stop), while its work or task is open and the agent is not running again
function unansweredReportItems(
  facts: StatusFacts,
  // Milliseconds since 1970
  now: number
): AttentionItem[] {
  const { events } = facts
  const lastReportOfAgent = new Map<
    string,
    { readonly report: WrittenEvent; readonly owner: string; readonly index: number }
  >()
  events.forEach((event, index) => {
    const owner = event.work ?? event.task
    if (event.type === 'agent-reported' && owner) {
      lastReportOfAgent.set(`${owner} ${event.agent ?? event.id}`, { report: event, owner, index })
    }
  })
  const openAgents = openOwnersAgents(facts)
  return [...lastReportOfAgent].flatMap(([agentOfOwner, { report, owner, index }]): AttentionItem[] => {
    const agents = openAgents.get(owner)
    if (!agents) {
      return []
    }
    const agent = agents.find((one) => {
      return one.id === report.agent
    })
    const isRunningAgain = agent !== undefined && agentStateAt(agent, now) === 'running'
    const isAnswered = events.slice(index + 1).some((later) => {
      return (later.work ?? later.task) === owner && !TYPES_THAT_DO_NOT_ANSWER_A_REPORT.has(later.type)
    })
    if (isRunningAgain || isAnswered) {
      return []
    }
    const name = [agent?.role ?? 'agent', report.agent].filter(Boolean).join(' ')
    return [
      {
        who: 'lead',
        say: `the ${name} of ${owner} has reported: read its report, and record what follows`,
        key: `reported:${agentOfOwner}`,
        ...ownerField(owner, facts),
        rank: RANK_OF_KIND.unansweredReport,
      },
    ]
  })
}

// The agents of each open work and task, by its handle
function openOwnersAgents(facts: StatusFacts): Map<string, readonly AgentStatus[]> {
  return new Map([
    ...facts.works.flatMap((status) => {
      return status.work.closed ? [] : [[status.work.handle, status.agents] as const]
    }),
    ...facts.tasks.flatMap((status) => {
      return status.task.closed ? [] : [[status.task.handle, status.agents] as const]
    }),
  ])
}

// The field that ties an item to the work or the task it is of
function ownerField(owner: string, facts: StatusFacts): { readonly work: string } | { readonly task: string } {
  const isWork = facts.works.some((status) => {
    return status.work.handle === owner
  })
  return isWork ? { work: owner } : { task: owner }
}

// An agent of an open work or task that ended without a report, until a report
// of it is recorded: its last sign, its worktree while it is there, and the
// command that records what it did
function endedWithoutReportItems(
  facts: StatusFacts,
  // Milliseconds since 1970
  now: number
): AttentionItem[] {
  return [...openOwnersAgents(facts)].flatMap(([owner, agents]) => {
    return agents.flatMap((agent): AttentionItem[] => {
      if (agentStateAt(agent, now) !== 'ended') {
        return []
      }
      return [
        {
          who: 'lead',
          say: endedWithoutReportText(agent, owner),
          key: `ended:${agent.id}`,
          ...ownerField(owner, facts),
          rank: RANK_OF_KIND.endedWithoutReport,
        },
      ]
    })
  })
}

function endedWithoutReportText(agent: AgentStatus, owner: string): string {
  const lastSign = `${agent.lastSignAt.slice(0, MINUTE_LENGTH)} UTC`
  const worktree = agent.worktree ? `, its worktree ${agent.worktree}` : ''
  return `the ${agent.role} ${agent.id} of ${owner} ended without a report (its last sign ${lastSign}${worktree}): find what it did, and record it with yarn work event agent-reported --agent ${agent.id} --did ... --needs ...`
}

// A paper of an open work that cites a law that does not stand
function staleCitationItems(facts: StatusFacts): AttentionItem[] {
  return facts.staleCitations.map((citation) => {
    return {
      who: 'lead',
      say: `${citation}: the paper cites a law that does not stand; take the citation out or bring it to the owner`,
      key: `cite:${citation}`,
      rank: RANK_OF_KIND.staleCitation,
    }
  })
}

// Something to settle that is the owner's, open for more than a day
function longOpenItems(facts: StatusFacts, now: number): AttentionItem[] {
  return openMatters(facts.events, facts.laws).flatMap((matter): AttentionItem[] => {
    const what = ownersMatterText(matter)
    const isOpenForLong = now - Date.parse(matter.at) > LONG_OPEN_AFTER_MS
    if (what === undefined || !isOpenForLong) {
      return []
    }
    const name = questionName(matter) ?? matter.type
    return [
      {
        who: 'owner',
        say: `${name}, open since ${dayOf(matter.at)}: ${what}`,
        key: `settle:${matter.id}`,
        ...(matter.work ? { work: matter.work } : {}),
        rank: RANK_OF_KIND.longOpen,
      },
    ]
  })
}

// What a thing that is the owner's to settle says; nothing of a thing that is
// not the owner's
function ownersMatterText(matter: WrittenEvent): string | undefined {
  switch (matter.type) {
    case 'awaiting-owner': {
      return matter.question
    }
    case 'law-proposal': {
      return matter.text
    }
    case 'law-doubted': {
      return `LAW-${matter.law} is in doubt: ${matter.missing}`
    }
    case 'law-broken': {
      return `LAW-${matter.law} was broken: ${matter.what}`
    }
    default: {
      return undefined
    }
  }
}

// What is left open (put off, blocked, found) for too long: one line for all of
// it, its count and its oldest
function leftOpenItems(facts: StatusFacts, now: number): AttentionItem[] {
  const old = openMatters(facts.events, facts.laws).filter((matter) => {
    return LEFT_OPEN_TYPES.has(matter.type) && now - Date.parse(matter.at) > LEFT_OPEN_AFTER_MS
  })
  const oldest = old[0]
  if (!oldest) {
    return []
  }
  return [
    {
      who: 'lead',
      say: `${old.length} left open for over ${LEFT_OPEN_DAYS} days (put off, blocked, found), the oldest since ${dayOf(oldest.at)}: check each against the repo and settle what is over (yarn work event settled --event <id>; the ids are in ${STATUS_FILE})`,
      key: 'left-open',
      rank: RANK_OF_KIND.leftOpen,
    },
  ]
}

// The handles of the open works and tasks that are held
function heldHandles(facts: StatusFacts): Set<string> {
  return new Set([
    ...facts.works.flatMap(({ work, hold }) => {
      return hold ? [work.handle] : []
    }),
    ...facts.tasks.flatMap(({ task, hold }) => {
      return hold ? [task.handle] : []
    }),
  ])
}

// What is to be started, or asked about: a hold that is due, and what the owner
// asked on the site to start
function toStartItems(facts: StatusFacts, now: number): AttentionItem[] {
  const held = [
    ...facts.works.map(({ work, hold }) => {
      return { handle: work.handle, hold }
    }),
    ...facts.tasks.map(({ task, hold }) => {
      return { handle: task.handle, hold }
    }),
  ].flatMap(({ handle, hold }) => {
    const say = hold && startText(handle, hold, now)
    return say ? [{ handle, say }] : []
  })
  const queued = facts.queued.flatMap(({ handle, startAskedAt }) => {
    return startAskedAt ? [{ handle, say: startAskedText(handle) }] : []
  })
  return [...held, ...queued, ...leftOpenToStart(facts)].map(({ handle, say }) => {
    return { who: 'lead', say, key: `start:${handle}`, rank: RANK_OF_KIND.toStart }
  })
}

// What the lead does about a hold now; none while it is to wait
function startText(handle: string, hold: Hold, now: number): string | undefined {
  if (hold.startAskedAt) {
    return startAskedText(handle)
  }
  if (!isHoldDue(hold, now)) {
    return undefined
  }
  const due = `${handle} was on hold until ${hold.until}, and that has come`
  return hold.starts === 'itself'
    ? `${due}: start it now, with yarn work start ${handle}, and begin it`
    : `${due}: tell the owner, and start it (yarn work start ${handle}) only on their word`
}

function startAskedText(handle: string): string {
  return `the owner asked on the site to start ${handle}: run yarn work start ${handle}, and begin it`
}

// What was left open and the owner asked on the site to start as a work, until
// one is opened from it or it is settled; each by the id of its event
function leftOpenToStart(facts: StatusFacts): { handle: string; say: string }[] {
  const open = new Set(
    openMatters(facts.events, facts.laws).map((matter) => {
      return matter.id
    })
  )
  return facts.events.flatMap((event) => {
    const id = event.type === 'start-asked' ? event.event : undefined
    if (id === undefined || !open.has(id) || worksFrom(facts.events, new Set([id])).length > 0) {
      return []
    }
    const say = `the owner asked on the site to start ${id} as a work: open it with yarn work open --from ${id} (with --spec, or --title, --text and --model), and begin it`
    return [{ handle: id, say }]
  })
}

/**
 * The lines for one reader, the most urgent first: no more than a reader is
 * given at a time, then how many more there are.
 */
export function attentionLines(
  /** The most urgent first. */
  items: readonly AttentionItem[],
  who: AttentionItem['who']
): string[] {
  const readersItems = items.filter((item) => {
    return item.who === who
  })
  const lines = readersItems.slice(0, MAX_LINES_PER_READER).map((item) => {
    const owner = item.work ?? item.task
    return `- ${item.say}${owner ? ` [${owner}]` : ''}`
  })
  if (readersItems.length > MAX_LINES_PER_READER) {
    lines.push(`and ${readersItems.length - MAX_LINES_PER_READER} more, said when these are fixed`)
  }
  return lines
}
