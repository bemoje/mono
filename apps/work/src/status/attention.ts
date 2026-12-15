/**
 * What needs attention: a short list of what someone must do now, each saying who and
 * what, made from what ./gatherStatus.ts gathered.
 *
 * An item is said to its reader and nowhere else: the page shows the owner none of them, but with the piece of work one
 * belongs to. At most `MAX_LINES_PER_READER` lines are printed to one reader, the most urgent first.
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { PieceStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import type { WorkEvent } from '../events/workEvent'
import { SHORT_SHA_LENGTH } from '../pieces/commits'
import { agentStateAt } from '../agents/agentStatus'
import { dayOf } from '../events/dayOf'
import { daysToMs } from '@bemoje/date/daysToMs'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../pieces/pieceStage'
import { questionName } from '../events/questions'

export type AttentionItem = {
  readonly who: 'lead' | 'owner'
  /** What to do, one line. */
  readonly say: string
  /** The same while the thing is the same: each thing is said once. */
  readonly key: string
  readonly work?: string
  /** Lower is more urgent. */
  readonly rank: number
}

/** How urgent each kind of item is: lower is more urgent. */
const RANK_OF_KIND = {
  readyToClose: 1,
  unansweredReport: 1,
  endedWithoutReport: 1,
  commitWithNoTask: 2,
  staleCitation: 3,
  longOpen: 4,
  leftOpen: 5,
} as const
/** A thing the owner has to settle is said once it is open this long. */
const LONG_OPEN_AFTER_MS = daysToMs(1)
/** What is put off, blocked or found is asked to be looked at again once it has been open this long. */
const LEFT_OPEN_DAYS = 3
const LEFT_OPEN_AFTER_MS = daysToMs(LEFT_OPEN_DAYS)
/** An ISO time to the minute, `2026-12-15T20:25` of `2026-12-15T20:25:41.000Z`. */
const MINUTE_LENGTH = '2026-12-15T20:25'.length
/** The most lines one reader is given at a time. */
const MAX_LINES_PER_READER = 10

/** What the hooks record by themselves: no answer to an agent's report. */
const TYPES_THAT_DO_NOT_ANSWER_A_REPORT: ReadonlySet<WorkEvent['type']> = new Set([
  'agent-reported',
  // An agent-joined may land after the report it belongs to
  'agent-joined',
  'session-started',
])

/** The things left open until someone settles them. */
const LEFT_OPEN_TYPES: ReadonlySet<WorkEvent['type']> = new Set(['deferred', 'blocked', 'found'])

/** The commits of an open piece with a plan that name no task of it. */
function commitsWithNoTaskItems(status: PieceStatus): AttentionItem[] {
  const work = status.piece.handle
  return status.commitsWithNoTask.map((commit) => {
    const shortSha = commit.sha.slice(0, SHORT_SHA_LENGTH)
    return {
      who: 'lead',
      say: `commit ${shortSha} ("${commit.subject}") of ${work} has no Task: line: place it with yarn work event commit-placed --work ${work} --commit ${shortSha} [--task N]`,
      key: `no-task:${commit.sha}`,
      work,
      rank: RANK_OF_KIND.commitWithNoTask,
    }
  })
}

/** An open piece whose plan's tasks are all done: what it owes on its way to be closed, said once a stage. */
function readyToCloseItems(status: PieceStatus): AttentionItem[] {
  const work = status.piece.handle
  const isEveryTaskDone =
    status.tasks.length > 0 &&
    status.tasks.every((task) => {
      return task.state === 'done'
    })
  if (!isEveryTaskDone) {
    return []
  }
  return [
    {
      who: 'lead',
      say: `every task of ${work} is done and it is still open; next: ${owedNext(status.stage, work)}`,
      key: `close:${work}:${status.stage.kind}`,
      work,
      rank: RANK_OF_KIND.readyToClose,
    },
  ]
}

/**
 * An agent reported, and nothing of its piece followed: its last report alone (an agent that stops while it waits on
 * work of its own reports at every stop), while its piece is open and the agent is not at work again.
 *
 * @param now - Milliseconds since 1970.
 */
function unansweredReportItems(facts: StatusFacts, now: number): AttentionItem[] {
  const { events } = facts
  const lastReportOfAgent = new Map<
    string,
    { readonly report: WorkEvent; readonly work: string; readonly index: number }
  >()
  events.forEach((event, index) => {
    if (event.type === 'agent-reported' && event.work) {
      const agentOfPiece = `${event.work} ${event.agent ?? event.id}`
      lastReportOfAgent.set(agentOfPiece, { report: event, work: event.work, index })
    }
  })
  return [...lastReportOfAgent].flatMap(([agentOfPiece, { report, work, index }]): AttentionItem[] => {
    const status = facts.pieces.find((one) => {
      return one.piece.handle === work
    })
    if (!status || status.piece.closed) {
      return []
    }
    const agent = status.agents.find((one) => {
      return one.id === report.agent
    })
    const isAtWorkAgain = agent !== undefined && agentStateAt(agent, now) === 'at-work'
    const isAnswered = events.slice(index + 1).some((later) => {
      return later.work === work && !TYPES_THAT_DO_NOT_ANSWER_A_REPORT.has(later.type)
    })
    if (isAtWorkAgain || isAnswered) {
      return []
    }
    const name = [agent?.role ?? 'agent', report.agent].filter(Boolean).join(' ')
    return [
      {
        who: 'lead',
        say: `the ${name} of ${work} has reported: read its report, and record what follows`,
        key: `reported:${agentOfPiece}`,
        work,
        rank: RANK_OF_KIND.unansweredReport,
      },
    ]
  })
}

/**
 * An agent of an open piece, or of none, that ended without a report, until a report of it is recorded: its last sign,
 * its worktree while it is there, and the command that records what it did.
 *
 * @param now - Milliseconds since 1970.
 */
function endedWithoutReportItems(facts: StatusFacts, now: number): AttentionItem[] {
  const ofOpenPieces = facts.pieces.flatMap((status) => {
    return status.piece.closed
      ? []
      : status.agents.map((agent) => {
          return { agent, work: status.piece.handle }
        })
  })
  const ofNoPiece = facts.agentsWithNoPiece.map((agent) => {
    return { agent, work: undefined }
  })
  return [...ofOpenPieces, ...ofNoPiece].flatMap(({ agent, work }): AttentionItem[] => {
    if (agentStateAt(agent, now) !== 'ended') {
      return []
    }
    return [
      {
        who: 'lead',
        say: endedWithoutReportText(agent, work),
        key: `ended:${agent.id}`,
        ...(work ? { work } : {}),
        rank: RANK_OF_KIND.endedWithoutReport,
      },
    ]
  })
}

function endedWithoutReportText(agent: AgentStatus, work: string | undefined): string {
  const ofPiece = work ? ` of ${work}` : ''
  const lastSign = `${agent.lastSignAt.slice(0, MINUTE_LENGTH)} UTC`
  const worktree = agent.worktree ? `, its worktree ${agent.worktree}` : ''
  return `the ${agent.role} ${agent.id}${ofPiece} ended without a report (its last sign ${lastSign}${worktree}): find what it did, and record it with yarn work event agent-reported --agent ${agent.id} --did ... --needs ...`
}

/** A paper of an open piece that cites a law that does not stand. */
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

/** What a thing that is the owner's to settle says; nothing of a thing that is not the owner's. */
function ownersMatterText(matter: WorkEvent): string | undefined {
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

/** Something to settle that is the owner's, open for more than a day. */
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

/** What is left open (put off, blocked, found) for more than `LEFT_OPEN_AFTER_MS`: one line for all of it, its count and its oldest. */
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
      say: `${old.length} left open for over ${LEFT_OPEN_DAYS} days (put off, blocked, found), the oldest since ${dayOf(oldest.at)}: check each against the repo and settle what is over (yarn work event settled --event <id>; the ids are in .work/status.md)`,
      key: 'left-open',
      rank: RANK_OF_KIND.leftOpen,
    },
  ]
}

/** Everything that needs doing now, by whom, the most urgent first, each thing once. */
export function attentionOf(facts: StatusFacts, now: number): AttentionItem[] {
  const openPieces = facts.pieces.filter((status) => {
    return !status.piece.closed
  })
  const items = [
    ...openPieces.flatMap((status) => {
      return [...commitsWithNoTaskItems(status), ...readyToCloseItems(status)]
    }),
    ...unansweredReportItems(facts, now),
    ...endedWithoutReportItems(facts, now),
    ...staleCitationItems(facts),
    ...longOpenItems(facts, now),
    ...leftOpenItems(facts, now),
  ]
  const said = new Set<string>()
  const uniqueItems = items.filter((item) => {
    const isNew = !said.has(item.key)
    said.add(item.key)
    return isNew
  })
  return uniqueItems.sort((a, b) => {
    return a.rank - b.rank
  })
}

/**
 * At most `MAX_LINES_PER_READER` lines for one reader, the most urgent first, then how many more there are.
 *
 * @param items - As `attentionOf` gives them: the most urgent first.
 */
export function attentionLines(items: readonly AttentionItem[], who: AttentionItem['who']): string[] {
  const readersItems = items.filter((item) => {
    return item.who === who
  })
  const lines = readersItems.slice(0, MAX_LINES_PER_READER).map((item) => {
    return `- ${item.say}${item.work ? ` [${item.work}]` : ''}`
  })
  if (readersItems.length > MAX_LINES_PER_READER) {
    lines.push(`and ${readersItems.length - MAX_LINES_PER_READER} more, said when these are fixed`)
  }
  return lines
}
