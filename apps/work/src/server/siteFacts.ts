/**
 * What `GET /api/site` gives the console: the work as typed things, not rows. Every type the site needs is exported
 * here, for `import type`.
 *
 * - A text is as it was recorded, never HTML. A path is from the main checkout; no absolute path of the machine and no
 *   value of the environment is in it, but in what an event's own words say.
 * - A paper is named with its size, never its text; an agent says only whether its brief and report are kept.
 * - Its size is bounded by what ../events/eventRetention.ts `withoutLongClosed` keeps, about a week of work: a closed
 *   piece goes with its events, commits and papers a week after it closed, an agent's activity a week after it was
 *   last written. Only decisions and notes of no piece, and what is still open, stay longer.
 */
import type { AgentStatus } from '../agents/agentStatus'
import type { AttentionItem } from '../status/attention'
import type { Paper } from '../pieces/papers'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { EVENT_FIELDS } from '../events/eventFields'
import type { EventField } from '../events/eventFields'
import type { Law } from '../laws/lawBook'
import type { AgentActivity } from '../agents/agentActivity'
import type { OrderLine } from '../pieces/orderLines'
import type { PieceStatus } from '../status/gatherStatus'
import type { RecordedOrder } from '../pieces/orderLines'
import type { RunGit } from '../git/runGit'
import type { Settlement } from '../events/settlement'
import type { StatusFacts } from '../status/gatherStatus'
import type { PieceCommit } from '../pieces/commits'
import type { DefinedTask } from '../pieces/pieceDefinition'
import type { PieceDefinition } from '../pieces/pieceDefinition'
import type { PieceStage } from '../pieces/pieceStage'
import type { Situation } from '../laws/lawBook'
import type { WorkEvent } from '../events/workEvent'
import { agentsWithNoPiece } from '../agents/agentStatus'
import { attentionOf } from '../status/attention'
import { designAndPlanOf } from '../pieces/papers'
import { gatherStatus } from '../status/gatherStatus'
import type { TextFlags } from '../database/agentTextsTable'
import { keptTextFlagsByAgent } from '../database/agentTextsTable'
import { peekPieceNumber } from '../database/pieceNumbers'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../pieces/pieceStage'
import path from 'node:path'
import { lastRewording } from '../events/questions'
import { questionAsReworded } from '../events/questions'
import { readAllAgentActivity } from '../database/liveTable'
import { readAllAgentDids } from '../database/agentDidsTable'
import type { AgentDid } from '../database/agentDidsTable'
import { readLawBook } from '../laws/lawBookFile'
import { recordedOrder } from '../pieces/orderLines'
import { taskNamedIn } from '../pieces/orderLines'

/** An event as it was recorded, oldest first: Activity and a piece's story are made of them. */
export type SiteEvent = WorkEvent
export type SiteEventOf<Type extends SiteEvent['type']> = Extract<SiteEvent, { readonly type: Type }>
/** A commit that names a piece (`Work:`), with the task its `Task:` line or a `commit-placed` gives it. */
export type SiteCommit = PieceCommit
/** What an agent is doing, its files and commits, as the hook around its tool calls last wrote it. */
type SiteAgentActivity = AgentActivity
/** A field of a type of event the owner records: the form for it is drawn from it. */
export type SiteEventField = EventField
/** A situation a law may hold in. */
type SiteSituation = Situation
/**
 * A line of the recorded order, matched to the piece and the task it names (../pieces/orderLines.ts).
 */
export type SiteOrderLine = OrderLine
/** What settled a thing: when, who, how, and the answer when there was one. */
export type SiteSettlement = Settlement
/** The body of a 409: a write refused because what it would settle is settled already, and by what. */
export type SiteSettlementRefusal = { readonly error: string; readonly settled: SiteSettlement }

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
type SiteOpenMatters = {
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
  /** Without its model, when the plan's head defines it. */
  readonly title: string
  /** The model and the split reason the plan's head gives it. */
  readonly model?: string
  readonly split?: DefinedTask['split']
  /** As ../pieces/pieceTasks.ts `pieceTasks` decides it. */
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

/**
 * A file of a piece's folder, or its design or plan: named, never with its text (`GET /api/paper` gives that). A
 * hidden one is not listed: one rule decides this and what `GET /api/paper` serves (../pieces/paperJudging.ts).
 */
export type SitePaper = {
  readonly name: string
  /** From the main checkout, with `/`. */
  readonly path: string
  /** None when it is not there. */
  readonly bytes?: number
  /** Why its text is not given: `is not text`; none when it is. */
  readonly unreadable?: string
}

/** A piece's definition: its reviews and each task's model and split reason (../pieces/pieceDefinition.ts). */
export type SiteDefinition = PieceDefinition
/** Where a piece stands (../pieces/pieceStage.ts). */
export type SiteStage = PieceStage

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
  /** The head of its plan, when it is one: `stage` says what keeps it from being one. */
  readonly definition?: SiteDefinition
  readonly stage: SiteStage
  /** What it owes next, in a line. */
  readonly owed: string
}

/** A law of the book, standing or repealed, with what is open about it. */
export type SiteLaw = Law & {
  readonly open: readonly (SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'> | SiteEventOf<'law-proposal'>)[]
}

/** The order last recorded, its lines matched, and Up next: its lines that name no task of a plan. */
export type SiteOrder = RecordedOrder

/** The types of event the owner records by hand on the site. */
export const SITE_EVENT_TYPES = ['decision', 'note', 'deferred', 'blocked', 'found', 'order-set'] as const

const QUIET_MS = minutesToMs(30)

/** Everything the console shows. */
export type SiteFacts = {
  readonly madeAt: string
  /** The name of the main checkout's folder. */
  readonly repoName: string
  /** `owner/name` on GitHub, when the origin says it. */
  readonly repo?: string
  /** An agent at work with no sign of life for this long is quiet. */
  readonly quietMs: number
  readonly open: SiteOpenMatters
  /** In the order opened. */
  readonly pieces: readonly SitePiece[]
  readonly nextPieceNumber: number
  readonly agentsWithNoPiece: readonly SiteAgent[]
  /** By agent. */
  readonly live: Readonly<Record<string, SiteAgentActivity>>
  /** What each agent did, by agent, the newest first: what was kept, for an agent from before they were kept its last. */
  readonly dids: Readonly<Record<string, readonly AgentDid[]>>
  readonly events: readonly SiteEvent[]
  readonly laws: readonly SiteLaw[]
  /** The situations of the law book, by name. */
  readonly situations: Readonly<Record<string, SiteSituation>>
  readonly order?: SiteOrder
  /** The fields of each type of event the owner records on the site. */
  readonly eventFields: Readonly<Record<string, Readonly<Record<string, SiteEventField>>>>
}

type KeptTexts = ReadonlyMap<string, TextFlags>

function withKeptTextFlags(agents: readonly AgentStatus[], texts: KeptTexts): SiteAgent[] {
  return agents.map((agent) => {
    const kept = texts.get(agent.id)
    return { ...agent, hasBrief: kept?.brief ?? false, hasReport: kept?.report ?? false }
  })
}

function siteQuestionOf(asked: SiteEventOf<'awaiting-owner'>, facts: StatusFacts): SiteQuestion {
  const reworded = lastRewording(facts.events, asked)
  const asReworded = questionAsReworded(facts.events, asked)
  const tasks = facts.pieces.find((one) => {
    return one.piece.handle === asked.work
  })?.tasks
  const holdsUpTask = asReworded.holdsUp && tasks ? taskNamedIn(asReworded.holdsUp, tasks) : undefined
  return {
    asked: asReworded,
    ...(reworded ? { rewordedAt: reworded.at } : {}),
    ...(holdsUpTask === undefined ? {} : { holdsUpTask }),
  }
}

function openMattersByKind(facts: StatusFacts): SiteOpenMatters {
  const open = openMatters(facts.events, facts.laws)
  const ofType = <Type extends SiteEvent['type']>(type: Type) => {
    return open.filter((event): event is SiteEventOf<Type> => {
      return event.type === type
    })
  }
  return {
    questions: ofType('awaiting-owner').map((asked) => {
      return siteQuestionOf(asked, facts)
    }),
    proposals: ofType('law-proposal'),
    doubts: ofType('law-doubted'),
    breaches: ofType('law-broken'),
    putOff: ofType('deferred'),
    blocked: ofType('blocked'),
    found: ofType('found'),
  }
}

function sitePaper(paper: Paper): SitePaper {
  const { name, path, bytes, unreadable } = paper
  return {
    name,
    path,
    ...(bytes === undefined ? {} : { bytes }),
    ...(unreadable === undefined ? {} : { unreadable }),
  }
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
    const defined = status.definition?.tasks.find((one) => {
      return one.n === task.n
    })
    return {
      n: task.n,
      title: defined?.title ?? task.title,
      ...(defined ? { model: defined.model } : {}),
      ...(defined?.split ? { split: defined.split } : {}),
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
  readonly forClaude: readonly AttentionItem[]
  readonly texts: KeptTexts
}

function sitePiece(status: PieceStatus, context: PieceContext): SitePiece {
  const { tasks: _own, design: _design, plan: _plan, ...piece } = status.piece
  const designAndPlan = designAndPlanOf(
    status.piece,
    status.papers.map((paper) => {
      return paper.path
    })
  )
  return {
    ...piece,
    ...designAndPlan,
    newsAt: status.newsAt,
    tasks: siteTasks(status, context.facts, context.questions),
    commits: status.commits,
    agents: withKeptTextFlags(status.agents, context.texts),
    papers: status.papers.map(sitePaper),
    forClaude: context.forClaude.flatMap((item) => {
      return item.who === 'lead' && item.work === piece.handle ? [item.say] : []
    }),
    ...(status.definition ? { definition: status.definition } : {}),
    stage: status.stage,
    owed: owedNext(status.stage, piece.handle),
  }
}

function siteLaws(facts: StatusFacts, open: SiteOpenMatters): SiteLaw[] {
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

/** Of an agent that has none kept, the one its row of `live` has: it ran before the doings were kept. */
function didsOfAgents(
  live: Readonly<Record<string, SiteAgentActivity>>,
  kept: Readonly<Record<string, readonly AgentDid[]>>
): Record<string, readonly AgentDid[]> {
  const fromRows = Object.entries(live).flatMap(([agent, { did }]) => {
    return did && !kept[agent] ? [[agent, [did]] as const] : []
  })
  return { ...kept, ...Object.fromEntries(fromRows) }
}

/** An event as the site gets it: an old `work-opened` without its design and plan, which its piece gives if shown. */
function siteEvent(event: WorkEvent): SiteEvent {
  if (event.type !== 'work-opened') {
    return event
  }
  const { design: _design, plan: _plan, ...rest } = event
  return rest
}

/** Everything the console shows of the main checkout, gathered now. */
export function siteFacts(mainCheckout: string, how: { readonly run: RunGit; readonly now?: number }): SiteFacts {
  const now = how.now ?? Date.now()
  const book = readLawBook(mainCheckout)
  const facts = gatherStatus(mainCheckout, { run: how.run, laws: book.laws, now })
  const live = readAllAgentActivity(mainCheckout)
  const texts = keptTextFlagsByAgent(mainCheckout)
  const open = openMattersByKind(facts)
  const context = { facts, questions: open.questions, forClaude: attentionOf(facts, now), texts }
  const noPieceAgents = agentsWithNoPiece(facts.events, (agent) => {
    return live[agent]?.at
  })
  const order = recordedOrder(facts.events, facts.pieces)
  return {
    madeAt: facts.madeAt,
    repoName: path.basename(path.resolve(mainCheckout)),
    ...(facts.repo ? { repo: facts.repo } : {}),
    quietMs: QUIET_MS,
    open,
    pieces: facts.pieces.map((status) => {
      return sitePiece(status, context)
    }),
    nextPieceNumber: peekPieceNumber(mainCheckout),
    agentsWithNoPiece: withKeptTextFlags(noPieceAgents, texts),
    live,
    dids: didsOfAgents(live, readAllAgentDids(mainCheckout)),
    events: facts.events.map(siteEvent),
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
