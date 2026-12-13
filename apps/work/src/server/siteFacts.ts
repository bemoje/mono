/**
 * What `GET /api/site` gives the console: the work as typed things, not rows. Every type the site needs is exported
 * here, for `import type`.
 *
 * - A text is as it was recorded, never HTML. A path is from the main checkout; no absolute path of the machine and no
 *   value of the environment is in it, but in what an event's own words say.
 * - A paper is named with its size, never its text; an agent says only whether its brief and report are kept.
 * - Its size is bounded by what ../events/workEvents.ts `withoutLongClosed` keeps, about a week of work: a closed
 *   piece goes with its events, commits and papers a week after it closed, a live entry a week after it was last
 *   written. Only decisions and notes of no piece, and what is still open, stay longer.
 */
import type { AgentStatus } from '../status/statusGather'
import { EVENT_FIELDS } from '../events/workEvents'
import type { EventField } from '../events/workEvents'
import type { Law } from '../laws/Law'
import type { LiveAgent } from '../status/statusLive'
import type { OrderLine } from '../pieces/orderLines'
import type { PieceStatus } from '../status/statusGather'
import { QUIET_MS } from '../page/statusPage'
import type { RunGit } from '../git/runGit'
import { SITE_EVENT_TYPES } from './siteData'
import type { Settled } from '../events/settledAlready'
import type { StatusFacts } from '../status/statusGather'
import type { TaskCommit } from '../pieces/taskState'
import type { WhenSpec } from '../laws/Law'
import type { WorkEvent } from '../events/workEvents'
import { agentsOf } from '../status/statusGather'
import { attentionOf } from '../status/statusAttention'
import { designAndPlanOf } from '../pieces/pieceFiles'
import { gatherStatus } from '../status/statusGather'
import { keptAgentTexts } from '../status/agentTexts'
import { nextPieceNumber } from '../pieces/pieces'
import { openMatters } from '../events/workEvents'
import { orderLines } from '../pieces/orderLines'
import path from 'node:path'
import { questionAsNow } from '../events/workEvents'
import { readAllLive } from '../status/statusLive'
import { readLawBook } from '../laws/lawBookFile'
import { taskNamedIn } from '../pieces/orderLines'

/** An event as it was recorded, oldest first: Activity and a piece's story are made of them. */
export type SiteEvent = WorkEvent
/** An event of one type. */
export type SiteEventOf<Type extends SiteEvent['type']> = Extract<SiteEvent, { readonly type: Type }>
/** A commit that names a piece (`Work:`), with the task its `Task:` line or a `commit-placed` gives it. */
export type SiteCommit = TaskCommit
/** What an agent is doing, its files and commits, as the hook around its tool calls last wrote it. */
export type SiteLiveEntry = LiveAgent
/** A field of a type of event the owner records: the form for it is drawn from it. */
export type SiteEventField = EventField
/** A situation a law may hold in. */
export type SiteSituation = WhenSpec
/** A line of the recorded order, matched to the piece and the task it names (../pieces/orderLines.ts). */
export type SiteOrderLine = OrderLine
/** What settled a thing: when, who, how, and the answer when there was one. */
export type SiteSettled = Settled
/** The body of a 409: a write refused because what it would settle is settled already, and by what. */
export type SiteSettledRefusal = { readonly error: string; readonly settled: SiteSettled }

/** A question to the owner that is open, as it reads now. */
export type SiteQuestion = {
  /** Its own words, with what each `question-reworded` of it said anew laid over them. */
  readonly asked: SiteEventOf<'awaiting-owner'>
  /** When it was last said anew. */
  readonly rewordedAt?: string
  /** The task of its piece's plan its `holdsUp` names, by the rule of the order's lines. */
  readonly holdsUpTask?: number
}

/** What is open until a `settled` names it, by kind. */
export type OpenMatters = {
  readonly questions: readonly SiteQuestion[]
  /** A law proposed, changed or repealed: answered as a question, by its number. */
  readonly proposals: readonly SiteEventOf<'law-proposal'>[]
  readonly doubts: readonly SiteEventOf<'law-doubted'>[]
  readonly breaches: readonly SiteEventOf<'law-broken'>[]
  readonly putOff: readonly SiteEventOf<'deferred'>[]
  readonly blocked: readonly SiteEventOf<'blocked'>[]
  readonly found: readonly SiteEventOf<'found'>[]
}

/** A task of a piece's plan. */
export type SiteTask = {
  readonly n: number
  readonly title: string
  /** Done by a commit that carries it or a `task-done`; now: the first not done while an agent of the piece works. */
  readonly state: 'done' | 'now' | 'todo'
  readonly steps: readonly string[]
  /** The commits that carry it, by hash, newest first. */
  readonly commits: readonly string[]
  /** The `task-done` that marked it done with no commit. */
  readonly markedDone?: SiteEventOf<'task-done'>
  /** The numbers of the open questions that hold it up. */
  readonly waitsOn: readonly number[]
}

/** A sub agent, by its `agent-joined`; at work while it has not reported. */
export type SiteAgent = AgentStatus & {
  /** Whether its brief and its whole report are kept: `GET /api/agent` gives them. */
  readonly hasBrief: boolean
  readonly hasReport: boolean
}

/** A file of a piece's folder, or its design or plan: named, never with its text (`GET /api/paper` gives that). */
export type SitePaper = {
  readonly name: string
  /** From the main checkout, with `/`. */
  readonly path: string
  /** None when it is not there. */
  readonly bytes?: number
}

/** A text as it is, and as HTML: Markdown made by markdown-it with raw HTML off, what it names made links. */
export type SiteText = { readonly text: string; readonly html: string }

/** `GET /api/paper?path=`: a paper `/api/site` lists, by its path. */
export type SitePaperText = SiteText & { readonly path: string }

/** `GET /api/agent?id=`: an agent's brief and its whole report, those that are kept. */
export type SiteAgentTexts = {
  readonly id: string
  readonly brief?: SiteText
  readonly report?: SiteText
  /** When either was last kept. */
  readonly at: string
}

/** Where `GET /api/find?q=` found the words: in a paper's line, or in the path of a file a commit or an agent wrote. */
export type SiteHit = {
  readonly path: string
  /** The piece of the paper, the commit or the agent; none for an agent of no piece. */
  readonly work?: string
  /** In a paper: the line's number, from 1, and the line cut around the hit. */
  readonly line?: { readonly n: number; readonly text: string }
}

/** `GET /api/find?q=`: the first hits, and whether there were more. */
export type SiteFound = { readonly hits: readonly SiteHit[]; readonly more: boolean }

/** A piece of work, open or closed this week. */
export type SitePiece = {
  readonly handle: string
  readonly number: number
  readonly title: string
  readonly openedAt: string
  readonly closed?: { readonly at: string; readonly outcome: 'done' | 'given-up' }
  /** Its folder, from the main checkout; it may not be there. */
  readonly folder: string
  /** The paths of its design and plan among its papers. */
  readonly design?: string
  readonly plan?: string
  /** When the newest thing known of it came in: an event of it, a commit. */
  readonly newsAt: string
  /** Its own tasks of its plan; none with no plan. */
  readonly tasks: readonly SiteTask[]
  /** Newest first. */
  readonly commits: readonly SiteCommit[]
  readonly agents: readonly SiteAgent[]
  /** Its design, its plan, then the files of its folder, newest first. */
  readonly papers: readonly SitePaper[]
  /** What Claude is to do about it now, most urgent first. */
  readonly forClaude: readonly string[]
}

/** A law of the book, standing or repealed, with what is open about it. */
export type SiteLaw = Law & {
  readonly open: readonly (SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'> | SiteEventOf<'law-proposal'>)[]
}

/** The order last recorded. */
export type SiteOrder = {
  /** The `order-set` that recorded it, without its list. */
  readonly set: Omit<SiteEventOf<'order-set'>, 'list'>
  readonly lines: readonly SiteOrderLine[]
  /** Its lines that name no task of a plan (the owner's Q10). */
  readonly upNext: readonly SiteOrderLine[]
}

/** Everything the console shows. */
export type SiteFacts = {
  readonly madeAt: string
  /** The name of the main checkout's folder. */
  readonly repoName: string
  /** `owner/name` on GitHub, when the origin says it. */
  readonly repo?: string
  /** An agent at work with no sign of life for this long is quiet. */
  readonly quietMs: number
  readonly open: OpenMatters
  /** In the order opened. */
  readonly pieces: readonly SitePiece[]
  readonly nextPieceNumber: number
  readonly agentsWithNoPiece: readonly SiteAgent[]
  /** By agent. */
  readonly live: Readonly<Record<string, SiteLiveEntry>>
  readonly events: readonly SiteEvent[]
  readonly laws: readonly SiteLaw[]
  /** The situations of the law book, by name. */
  readonly situations: Readonly<Record<string, SiteSituation>>
  readonly order?: SiteOrder
  /** The fields of each type of event the owner records on the site. */
  readonly eventFields: Readonly<Record<string, Readonly<Record<string, SiteEventField>>>>
}

type KeptTexts = ReturnType<typeof keptAgentTexts>

function withTexts(agents: readonly AgentStatus[], texts: KeptTexts): SiteAgent[] {
  return agents.map((agent) => {
    const kept = texts.get(agent.id)
    return { ...agent, hasBrief: kept?.brief ?? false, hasReport: kept?.report ?? false }
  })
}

function openQuestion(asked: SiteEventOf<'awaiting-owner'>, facts: StatusFacts): SiteQuestion {
  const reworded = facts.events.findLast((event) => {
    return event.type === 'question-reworded' && event.of.trim().toLowerCase() === `q${asked.q}`
  })
  const now = questionAsNow(facts.events, asked)
  const tasks = facts.pieces.find((one) => {
    return one.piece.handle === asked.work
  })?.tasks
  const holdsUpTask = now.holdsUp && tasks ? taskNamedIn(now.holdsUp, tasks) : undefined
  return {
    asked: now,
    ...(reworded && asked.q !== undefined ? { rewordedAt: reworded.at } : {}),
    ...(holdsUpTask === undefined ? {} : { holdsUpTask }),
  }
}

function openMattersByKind(facts: StatusFacts): OpenMatters {
  const open = openMatters(facts.events, facts.laws)
  const ofType = <Type extends SiteEvent['type']>(type: Type) => {
    return open.filter((event): event is SiteEventOf<Type> => {
      return event.type === type
    })
  }
  return {
    questions: ofType('awaiting-owner').map((asked) => {
      return openQuestion(asked, facts)
    }),
    proposals: ofType('law-proposal'),
    doubts: ofType('law-doubted'),
    breaches: ofType('law-broken'),
    putOff: ofType('deferred'),
    blocked: ofType('blocked'),
    found: ofType('found'),
  }
}

function sitePaper(paper: PieceStatus['papers'][number]): SitePaper {
  return { name: paper.name, path: paper.path, ...(paper.bytes === undefined ? {} : { bytes: paper.bytes }) }
}

function siteTasks(status: PieceStatus, facts: StatusFacts, questions: readonly SiteQuestion[]): SiteTask[] {
  const { handle } = status.piece
  return status.tasks.map((task) => {
    const markedDone = facts.events.findLast((event): event is SiteEventOf<'task-done'> => {
      return event.type === 'task-done' && event.work === handle && event.task === task.n
    })
    const commits = status.commits.flatMap((commit) => {
      return commit.task === task.n ? [commit.sha] : []
    })
    const waitsOn = questions.flatMap(({ asked, holdsUpTask }) => {
      return asked.work === handle && holdsUpTask === task.n && asked.q !== undefined ? [asked.q] : []
    })
    return {
      n: task.n,
      title: task.title,
      state: task.state,
      steps: task.steps,
      commits,
      ...(markedDone ? { markedDone } : {}),
      waitsOn,
    }
  })
}

type PieceContext = {
  readonly facts: StatusFacts
  readonly questions: readonly SiteQuestion[]
  readonly forClaude: ReturnType<typeof attentionOf>
  readonly texts: KeptTexts
}

function sitePiece(status: PieceStatus, context: PieceContext): SitePiece {
  const { tasks: _own, design: _design, plan: _plan, ...piece } = status.piece
  const named = designAndPlanOf(
    status.piece,
    status.papers.map((paper) => {
      return paper.path
    })
  )
  return {
    ...piece,
    ...named,
    newsAt: status.newsAt,
    tasks: siteTasks(status, context.facts, context.questions),
    commits: status.commits,
    agents: withTexts(status.agents, context.texts),
    papers: status.papers.map(sitePaper),
    forClaude: context.forClaude.flatMap((item) => {
      return item.who === 'lead' && item.work === piece.handle ? [item.say] : []
    }),
  }
}

function siteLaws(facts: StatusFacts, open: OpenMatters): SiteLaw[] {
  const ofLaws = [...open.doubts, ...open.breaches, ...open.proposals]
  return facts.laws.map((law) => {
    return {
      ...law,
      open: ofLaws.filter((event) => {
        return event.law === law.number
      }),
    }
  })
}

function siteOrder(facts: StatusFacts): SiteOrder | undefined {
  const set = facts.events.findLast((event): event is SiteEventOf<'order-set'> => {
    return event.type === 'order-set'
  })
  if (!set) {
    return undefined
  }
  const { list, ...recorded } = set
  const pieces = facts.pieces.map((status) => {
    return { handle: status.piece.handle, number: status.piece.number, tasks: status.tasks }
  })
  const lines = orderLines(list, { ...(set.work ? { work: set.work } : {}), pieces })
  return {
    set: recorded,
    lines,
    upNext: lines.filter((line) => {
      return line.task === undefined
    }),
  }
}

/** Everything the console shows of the main checkout, gathered now. */
export function siteFacts(main: string, how: { readonly run: RunGit; readonly now?: Date }): SiteFacts {
  const now = how.now ?? new Date()
  const book = readLawBook(main)
  const facts = gatherStatus(main, { run: how.run, laws: book.laws, now })
  const live = readAllLive(main)
  const texts = keptAgentTexts(main)
  const open = openMattersByKind(facts)
  const context = { facts, questions: open.questions, forClaude: attentionOf(facts, now), texts }
  const agentsWithNoPiece = agentsOf(facts.events, undefined, (agent) => {
    return live[agent]?.at
  })
  const order = siteOrder(facts)
  return {
    madeAt: facts.madeAt,
    repoName: path.basename(path.resolve(main)),
    ...(facts.repo ? { repo: facts.repo } : {}),
    quietMs: QUIET_MS,
    open,
    pieces: facts.pieces.map((status) => {
      return sitePiece(status, context)
    }),
    nextPieceNumber: nextPieceNumber(main),
    agentsWithNoPiece: withTexts(agentsWithNoPiece, texts),
    live,
    events: facts.events,
    laws: siteLaws(facts, open),
    situations: book.whens,
    ...(order ? { order } : {}),
    eventFields: Object.fromEntries(
      SITE_EVENT_TYPES.map((type) => {
        return [type, EVENT_FIELDS[type]]
      })
    ),
  }
}
