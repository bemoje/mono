/**
 * What needs attention: a short list of what someone must do now, each saying who and
 * what, made from what ./statusGather.ts gathered.
 *
 * An item is said to its reader and nowhere else: the page shows the owner none of them, but with the piece of work one
 * belongs to. At most ten lines are printed to one reader, the most urgent first.
 */
import type { PieceStatus } from './statusGather'
import type { StatusFacts } from './statusGather'
import type { WorkEvent } from '../events/workEvents'
import { SHORT_SHA_LENGTH } from '../pieces/taskState'
import { openMatters } from '../events/workEvents'

export type AttentionItem = {
  /** `lead` or `owner`. */
  readonly who: string
  /** What to do, one line. */
  readonly say: string
  /** The same while the thing is the same: each thing is said once. */
  readonly key: string
  readonly work?: string
  /** Lower is more urgent. */
  readonly rank: number
}

const DAY_MS = 24 * 60 * 60 * 1000
/** The most lines one reader is given at a time. */
const MOST_LINES = 10
const DATE_LENGTH = '2026-12-12'.length

/** What the hooks record by themselves: no answer to an agent's report. */
const NO_ANSWER_TO_A_REPORT: ReadonlySet<WorkEvent['type']> = new Set([
  'agent-reported',
  // An agent-joined may land after the report it belongs to
  'agent-joined',
  'session-started',
])

/** The commits of an open piece with a plan that name no task of it. */
function commitsWithNoTaskItems(status: PieceStatus): AttentionItem[] {
  const work = status.piece.handle
  return status.commitsWithNoTask.map((commit) => {
    return {
      who: 'lead',
      say: `commit ${commit.sha.slice(0, SHORT_SHA_LENGTH)} ("${commit.subject}") of ${work} has no Task: line: place it with yarn work event commit-placed --work ${work} --commit ${commit.sha.slice(0, SHORT_SHA_LENGTH)} [--task N]`,
      key: `no-task:${commit.sha}`,
      work,
      rank: 2,
    }
  })
}

/** An open piece whose plan's tasks are all done: it is ready to close. */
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
      say: `every task of ${work} is done and it is still open: yarn work close --work ${work} when the owner has seen it`,
      key: `close:${work}`,
      work,
      rank: 1,
    },
  ]
}

/**
 * An agent reported, and nothing of its piece followed: its last report alone (an agent that stops while it waits on
 * work of its own reports at every stop), while its piece is open and the agent is not at work again.
 */
function unansweredReportItems(facts: StatusFacts): AttentionItem[] {
  const { events } = facts
  const lastReportOfAgent = new Map<string, number>()
  events.forEach((event, i) => {
    if (event.type === 'agent-reported' && event.work) {
      lastReportOfAgent.set(`${event.work} ${event.agent ?? event.id}`, i)
    }
  })
  return [...lastReportOfAgent].flatMap(([key, i]): AttentionItem[] => {
    const report = events[i]
    const status = facts.pieces.find((one) => {
      return one.piece.handle === report?.work
    })
    if (!report?.work || !status || status.piece.closed) {
      return []
    }
    const agent = status.agents.find((one) => {
      return one.id === report.agent
    })
    const isAtWorkAgain = agent !== undefined && !agent.reported
    const isAnswered = events.slice(i + 1).some((later) => {
      return later.work === report.work && !NO_ANSWER_TO_A_REPORT.has(later.type)
    })
    if (isAtWorkAgain || isAnswered) {
      return []
    }
    const name = [agent?.role ?? 'agent', report.agent].filter(Boolean).join(' ')
    return [
      {
        who: 'lead',
        say: `the ${name} of ${report.work} has reported: read its report, and record what follows`,
        key: `reported:${key}`,
        work: report.work,
        rank: 1,
      },
    ]
  })
}

/** A paper of an open piece that cites a law that does not stand. */
function staleCitationItems(facts: StatusFacts): AttentionItem[] {
  return facts.staleCitations.map((citation) => {
    return {
      who: 'lead',
      say: `${citation}: the paper cites a law that does not stand; take the citation out or bring it to the owner`,
      key: `cite:${citation}`,
      rank: 3,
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
function longOpenItems(facts: StatusFacts, now: Date): AttentionItem[] {
  return openMatters(facts.events, facts.laws).flatMap((matter): AttentionItem[] => {
    const what = ownersMatterText(matter)
    const isOpenForLong = now.getTime() - Date.parse(matter.at) > DAY_MS
    if (what === undefined || !isOpenForLong) {
      return []
    }
    const name = 'q' in matter && matter.q !== undefined ? `Q${matter.q}` : matter.type
    return [
      {
        who: 'owner',
        say: `${name}, open since ${matter.at.slice(0, DATE_LENGTH)}: ${what}`,
        key: `settle:${matter.id}`,
        ...(matter.work ? { work: matter.work } : {}),
        rank: 4,
      },
    ]
  })
}

/** Everything that needs doing now, by whom, the most urgent first, each thing once. */
export function attentionOf(facts: StatusFacts, now: Date): AttentionItem[] {
  const openPieces = facts.pieces.filter((status) => {
    return !status.piece.closed
  })
  const items = [
    ...openPieces.flatMap((status) => {
      return [...commitsWithNoTaskItems(status), ...readyToCloseItems(status)]
    }),
    ...unansweredReportItems(facts),
    ...staleCitationItems(facts),
    ...longOpenItems(facts, now),
  ]
  const said = new Set<string>()
  const once = items.filter((item) => {
    const isNew = !said.has(item.key)
    said.add(item.key)
    return isNew
  })
  return once.sort((a, b) => {
    return a.rank - b.rank
  })
}

/** At most ten lines for one reader, the most urgent first, then how many more there are: they are said as these are fixed. */
export function attentionLines(items: readonly AttentionItem[], who: string): string[] {
  const mine = items
    .filter((item) => {
      return item.who === who
    })
    .sort((a, b) => {
      return a.rank - b.rank
    })
  const lines = mine.slice(0, MOST_LINES).map((item) => {
    return `- ${item.say}${item.work ? ` [${item.work}]` : ''}`
  })
  if (mine.length > MOST_LINES) {
    lines.push(`and ${mine.length - MOST_LINES} more, said when these are fixed`)
  }
  return lines
}
