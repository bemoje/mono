import type { Gate } from '../events/writtenEvent'
import type { AgentStatus } from '../agents/agentStatus'
import type { AttentionItem } from '../status/attention'
import type { Paper } from '../works/papers'
import { EVENT_FIELDS } from '../events/eventFields'
import type { EventField } from '../events/eventFields'
import type { Law } from '../laws/lawBook'
import type { AgentActivity } from '../agents/agentActivity'
import type { TaskStatus } from '../status/gatherStatus'
import type { WorkStatus } from '../status/gatherStatus'
import type { GatePass } from '../works/gatePasses'
import type { WorkSubtask } from '../works/workSubtasks'
import type { RunGit } from '../git/runGit'
import type { Settlement } from '../events/settlement'
import type { StatusFacts } from '../status/gatherStatus'
import type { Commit } from '../works/commits'
import type { WorkDefinition } from '../works/workDefinition'
import type { WorkStage } from '../works/workStage'
import type { Situation } from '../laws/lawBook'
import type { WrittenEvent } from '../events/writtenEvent'
import type { Hold } from '../works/holds'
import type { QueuedItem } from '../queue/queuedItems'
import type { StatusGroup } from '../status/statusGroups'
import type { WaitingSpec } from '../works/waitingSpecs'
import type { IsAlive } from '../gates/gateRuns'
import type { SiteGates } from '../gates/gateRuns'
import { attentionOf } from '../status/attention'
import { designAndPlanOf } from '../works/papers'
import { specOf } from '../works/papers'
import { gatherStatus } from '../status/gatherStatus'
import { groupOfQueued } from '../status/statusGroups'
import type { TextFlags } from '../database/agentTextsTable'
import { keptTextFlagsByAgent } from '../database/agentTextsTable'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../works/workStage'
import path from 'node:path'
import { lastRewording } from '../events/questions'
import { questionAsReworded } from '../events/questions'
import { readAllAgentActivity } from '../database/liveTable'
import { readAllAgentDids } from '../database/agentDidsTable'
import type { AgentDid } from '../database/agentDidsTable'
import { readLawBook } from '../laws/lawBookFile'
import { subtaskNamedIn } from '../works/subtaskNamedIn'
import { isProcessAlive } from '../gates/processAlive'
import { readGateRuns } from '../database/gateRunsTable'
import { siteGatesOf } from '../gates/gateRuns'

export type { SiteGateRun } from '../gates/gateRuns'
export type { SiteGates } from '../gates/gateRuns'

/** An event as it was recorded, oldest first: Activity and a work's story are made of them. */
export type SiteEvent = WrittenEvent
export type SiteEventOf<Type extends SiteEvent['type']> = Extract<SiteEvent, { readonly type: Type }>
/** A commit that names a work (`Work:`), with the subtask its `Subtask:` line or a `commit-placed` gives it. */
export type SiteCommit = Commit
// What an agent is doing, its files and commits, as the hook around its tool
// calls last wrote it
type SiteAgentActivity = AgentActivity
/** A field of a type of event the owner records: the form for it is drawn from it. */
export type SiteEventField = EventField
// A situation a law may hold in
type SiteSituation = Situation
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
  /** The subtask of its work that what it holds up names. */
  readonly holdsUpSubtask?: number
}

// What is open until it is settled, by kind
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

/** A subtask of a work's definition. */
export type SiteSubtask = {
  readonly n: number
  /** Without what is in parentheses. */
  readonly title: string
  readonly kind: WorkSubtask['kind']
  /** The model of its sub agent; none of an owner review and a gate. */
  readonly model?: string
  /** The gate, of a gate's subtask. */
  readonly gate?: WorkSubtask['gate']
  /** Whether it is done, the one being done now, or still to do. */
  readonly state: 'done' | 'now' | 'todo'
  /** The commits that carry it, by hash, newest first. */
  readonly commits: readonly string[]
  /** The `subtask-done` that marked it done with no commit. */
  readonly markedDone?: SiteEventOf<'subtask-done'>
  /** The numbers of the open questions that hold it up. */
  readonly waitsOn: readonly number[]
}

/**
 * A sub agent, by its `agent-joined`. Its state depends on when it is asked, so it is not a field. A running one has
 * what it is at now, with how long, its dot and its wait as they were when the facts were gathered.
 */
export type SiteAgent = AgentStatus & {
  /** Whether its brief and its whole report are kept: `GET /api/agent` gives them. */
  readonly hasBrief: boolean
  readonly hasReport: boolean
}

/**
 * A file of a work's directory, or its design or plan: named, never with its text (`GET /api/paper` gives that). A
 * hidden one is not listed: one rule decides this and what `GET /api/paper` serves.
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

/** A work's definition: each subtask's kind, and its model or gate. */
export type SiteDefinition = WorkDefinition
/** Where a work stands. */
export type SiteStage = WorkStage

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
  /** The work of the paper, the commit or the agent. */
  readonly work?: string
  /** The task of the paper, the commit or the agent. */
  readonly task?: string
  /** In a paper: the line's number, from 1, and the line cut around the hit. */
  readonly line?: { readonly n: number; readonly text: string }
}

/** `GET /api/find?q=`: the first hits, and whether there were more. */
export type SiteFound = { readonly hits: readonly SiteHit[]; readonly more: boolean }

/**
 * `GET /api/gate-log?point=`: the log of the gate that runs now, or else of the newest failed one, from the point the
 * last answer gave; none the first time. Its text goes after what the page has, or replaces it when the answer says it is
 * anew.
 */
export type SiteGateLog =
  | { readonly isFound: false }
  | {
      readonly isFound: true
      /** Where the log is, from the main checkout. */
      readonly path: string
      readonly gate: Gate
      /** Whether the run goes on: else it failed, and no gate runs. */
      readonly isRunning: boolean
      /** The handle of the open work whose branch it runs on. */
      readonly handle?: string
      readonly text: string
      readonly isAnew: boolean
      /** What the next request gives back. */
      readonly point: string
    }

// What a work and a task have alike on the site: the story of their agents,
// commits, gate passes and papers
type SiteStory = {
  readonly handle: string
  readonly number: number
  readonly title: string
  readonly group: SiteGroup
  /** Of an open one that is held. */
  readonly hold?: SiteHold
  /** What an open one is blocked on, each. */
  readonly blockedOn: readonly string[]
  readonly openedAt: string
  readonly closed?: { readonly at: string; readonly outcome: 'done' | 'given-up' }
  /** Its directory, from the main checkout; it may not be there. */
  readonly directory: string
  /** When the newest thing known of it came in: an event of it, a commit. */
  readonly newsAt: string
  /** Newest first. */
  readonly commits: readonly SiteCommit[]
  /** The passes of a gate on one of its commits, oldest first. */
  readonly gatePasses: readonly GatePass[]
  readonly agents: readonly SiteAgent[]
  /** The files of its directory, newest first; a work's design and plan come first. */
  readonly papers: readonly SitePaper[]
  /** What Claude is to do about it now, most urgent first. */
  readonly forClaude: readonly string[]
}

/** Where a work, a task, a queued item or a spec stands: the groups of the lists. */
export type SiteGroup = StatusGroup
/** That a work or a task waits, and until what. */
export type SiteHold = Hold
/** A thing to do later that has no spec yet, with where it stands. */
export type SiteQueued = QueuedItem & { readonly group: SiteGroup }
/** A spec that no work was opened from yet. */
export type SiteSpec = WaitingSpec

/** A work, open or closed this week. */
export type SiteWork = SiteStory & {
  readonly kind: 'work'
  /** The paths of its spec, design and plan among its papers. */
  readonly spec?: string
  readonly design?: string
  readonly plan?: string
  /** The subtasks of its definition; none with no definition. */
  readonly subtasks: readonly SiteSubtask[]
  /** Its spec's subtasks, when they are a definition: where the work stands says what keeps them from being one. */
  readonly definition?: SiteDefinition
  readonly stage: SiteStage
  /** What it owes next, in a line. */
  readonly owed: string
}

/** A task, open or closed this week. */
export type SiteTask = SiteStory & {
  readonly kind: 'task'
  /** Why it may not close as done now, of an open task; none when it may. */
  readonly closeRefusal?: string
}

/** A work or a task: what the console lists and gives a page. */
export type SiteWorkOrTask = SiteWork | SiteTask

/** A law of the book, standing or repealed, with what is open about it. */
export type SiteLaw = Law & {
  readonly open: readonly (SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'> | SiteEventOf<'law-proposal'>)[]
}

/** The types of event the owner records by hand on the site. */
export const SITE_EVENT_TYPES = ['decision', 'note', 'deferred', 'blocked', 'found'] as const

/**
 * Everything the console shows: the work as typed things, not rows.
 *
 * - A text is as it was recorded, never HTML. A path is from the main checkout;
 *   no absolute path of the machine and no value of the environment is in it,
 *   but in what an event's own words say.
 * - A paper is named with its size, never its text; an agent says only whether
 *   its brief and report are kept.
 * - Its size is bounded to about a week of work: a closed work goes with its
 *   events, commits and papers a week after it closed, an agent's activity a
 *   week after it was last written. Only decisions and notes of no work, and
 *   what is still open, stay longer.
 *
 * Every type the site needs is exported beside it, for a type-only import.
 */
export type SiteFacts = {
  readonly madeAt: string
  /** The name of the main checkout's directory. */
  readonly repoName: string
  /** `owner/name` on GitHub, when the origin says it. */
  readonly repo?: string
  readonly open: SiteOpenMatters
  /** In the order opened. */
  readonly works: readonly SiteWork[]
  /** The open tasks and those closed this week, in the order opened. */
  readonly tasks: readonly SiteTask[]
  /** The agents of no work and no task, those that reported this week too, in the order joined. */
  readonly lookups: readonly SiteAgent[]
  /** What is queued and is no work or task yet, in the order queued. */
  readonly queued: readonly SiteQueued[]
  readonly specs: readonly SiteSpec[]
  /** By agent. */
  readonly live: Readonly<Record<string, SiteAgentActivity>>
  /** What each agent did, by agent, the newest first: what was kept, for an agent from before they were kept its last. */
  readonly dids: Readonly<Record<string, readonly AgentDid[]>>
  readonly events: readonly SiteEvent[]
  readonly laws: readonly SiteLaw[]
  /** The situations of the law book, by name. */
  readonly situations: Readonly<Record<string, SiteSituation>>
  /** The fields of each type of event the owner records on the site. */
  readonly eventFields: Readonly<Record<string, Readonly<Record<string, SiteEventField>>>>
  /** The gates running, and how the newest ended. */
  readonly gates: SiteGates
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
  const subtasks = facts.works.find((one) => {
    return one.work.handle === asked.work
  })?.subtasks
  const holdsUpSubtask = asReworded.holdsUp && subtasks ? subtaskNamedIn(asReworded.holdsUp, subtasks) : undefined
  return {
    asked: asReworded,
    ...(reworded ? { rewordedAt: reworded.at } : {}),
    ...(holdsUpSubtask === undefined ? {} : { holdsUpSubtask }),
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

function siteSubtasks(status: WorkStatus, facts: StatusFacts, questions: readonly SiteQuestion[]): SiteSubtask[] {
  const { handle } = status.work
  return status.subtasks.map((subtask) => {
    const markedDone = facts.events.findLast((event): event is SiteEventOf<'subtask-done'> => {
      return event.type === 'subtask-done' && event.work === handle && event.subtask === subtask.n
    })
    const commits = status.commits.flatMap((commit) => {
      return commit.subtask === subtask.n ? [commit.sha] : []
    })
    const waitsOn = questions.flatMap(({ asked, holdsUpSubtask }) => {
      return asked.work === handle && holdsUpSubtask === subtask.n && asked.q !== undefined ? [asked.q] : []
    })
    const { n, title, kind, model, gate, state } = subtask
    return {
      n,
      title,
      kind,
      ...(model ? { model } : {}),
      ...(gate ? { gate } : {}),
      state,
      commits,
      ...(markedDone ? { markedDone } : {}),
      waitsOn,
    }
  })
}

type StoryContext = {
  readonly facts: StatusFacts
  readonly questions: readonly SiteQuestion[]
  readonly forClaude: readonly AttentionItem[]
  readonly texts: KeptTexts
}

// What a work and a task have alike, of the status of either
function siteStory(status: WorkStatus | TaskStatus, context: StoryContext): SiteStory {
  const { handle, number, title, openedAt, directory, closed } = 'work' in status ? status.work : status.task
  return {
    handle,
    number,
    title,
    group: status.group,
    ...(status.hold ? { hold: status.hold } : {}),
    blockedOn: status.blockedOn,
    openedAt,
    ...(closed ? { closed } : {}),
    directory,
    newsAt: status.newsAt,
    commits: status.commits,
    gatePasses: status.gatePasses,
    agents: withKeptTextFlags(status.agents, context.texts),
    papers: status.papers.map(sitePaper),
    forClaude: context.forClaude.flatMap((attention) => {
      return attention.who === 'lead' && (attention.work ?? attention.task) === handle ? [attention.say] : []
    }),
  }
}

function siteWork(status: WorkStatus, context: StoryContext): SiteWork {
  const paths = status.papers.map((paper) => {
    return paper.path
  })
  const spec = specOf(status.work, paths)
  return {
    ...siteStory(status, context),
    kind: 'work',
    ...(spec ? { spec } : {}),
    ...designAndPlanOf(paths),
    subtasks: siteSubtasks(status, context.facts, context.questions),
    ...(status.definition ? { definition: status.definition } : {}),
    stage: status.stage,
    owed: owedNext(status.stage, status.work.handle),
  }
}

function siteTask(status: TaskStatus, context: StoryContext): SiteTask {
  return {
    ...siteStory(status, context),
    kind: 'task',
    ...(status.closeRefusal === undefined ? {} : { closeRefusal: status.closeRefusal }),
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

// Of an agent that has no doings kept, the one its activity has: it ran before
// the doings were kept
function didsOfAgents(
  live: Readonly<Record<string, SiteAgentActivity>>,
  kept: Readonly<Record<string, readonly AgentDid[]>>
): Record<string, readonly AgentDid[]> {
  const fromRows = Object.entries(live).flatMap(([agent, { did }]) => {
    return did && !kept[agent] ? [[agent, [did]] as const] : []
  })
  return { ...kept, ...Object.fromEntries(fromRows) }
}

/** Everything the console shows of the main checkout, gathered now; `how` may say whether a gate's process is alive. */
export function siteFacts(
  mainCheckout: string,
  how: { readonly run: RunGit; readonly now?: number; readonly isAlive?: IsAlive }
): SiteFacts {
  const now = how.now ?? Date.now()
  const book = readLawBook(mainCheckout)
  const isAlive = how.isAlive ?? isProcessAlive
  const facts = gatherStatus(mainCheckout, { run: how.run, laws: book.laws, now, isAlive })
  const live = readAllAgentActivity(mainCheckout)
  const texts = keptTextFlagsByAgent(mainCheckout)
  const open = openMattersByKind(facts)
  const context = { facts, questions: open.questions, forClaude: attentionOf(facts, now), texts }
  return {
    madeAt: facts.madeAt,
    repoName: path.basename(path.resolve(mainCheckout)),
    ...(facts.repo ? { repo: facts.repo } : {}),
    open,
    works: facts.works.map((status) => {
      return siteWork(status, context)
    }),
    tasks: facts.tasks.map((status) => {
      return siteTask(status, context)
    }),
    lookups: withKeptTextFlags(facts.lookups, texts),
    queued: facts.queued.map((item) => {
      return { ...item, group: groupOfQueued(item) }
    }),
    specs: facts.specs,
    live,
    dids: didsOfAgents(live, readAllAgentDids(mainCheckout)),
    events: facts.events,
    laws: siteLaws(facts, open),
    situations: book.whens,
    eventFields: Object.fromEntries(
      SITE_EVENT_TYPES.map((type) => {
        return [type, EVENT_FIELDS[type]]
      })
    ),
    gates: siteGatesOf(readGateRuns(mainCheckout), mainCheckout, { now, isAlive }),
  }
}
