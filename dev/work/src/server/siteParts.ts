import type { AgentStatus } from '../agents/agentStatus'
import type { DefinedSubtask } from '../works/workDefinition'
import type { GateRun } from '../gates/gateRuns'
import type { Hold } from '../works/holds'
import type { IsAlive } from '../gates/gateRuns'
import type { PullRequestDesk } from './pullRequestDesk'
import type { ReferenceTargets } from './markdownHtml'
import type { ReadingHow } from './keptReads'
import type { ShownWeek } from '../works/shownWeek'
import type { Work } from '../works/works'
import type { ShownGateRun } from '../gates/gateRuns'
import type { SiteEventOf } from './siteTypes'
import type { SiteFile } from './siteTypes'
import type { SiteGate } from './siteTypes'
import type { SiteIsAt } from './siteTypes'
import type { SiteLeftOpen } from './siteTypes'
import type { SiteLink } from './siteTypes'
import type { SitePullRequest } from './siteTypes'
import type { SiteQuestion } from './siteTypes'
import type { SiteRunningAgent } from './siteTypes'
import type { SiteSaid } from './siteTypes'
import type { SiteText } from './siteTypes'
import type { Task } from '../tasks/tasks'
import type { SiteWorkRow } from './siteTypes'
import type { StatusFacts } from '../status/gatherStatus'
import type { TaskStatus } from '../status/gatherStatus'
import type { WorkStatus } from '../status/gatherStatus'
import type { WrittenEvent } from '../events/writtenEvent'
import { filesOfCommitsWithCounts } from '../works/workFiles'
import { keptStatus } from './keptReads'
import { keptWorktreeFiles } from './keptReads'
import { findQuestion } from '../events/questions'
import { hasOwnerReview } from '../works/landing'
import { isHoldDue } from '../works/holds'
import { isProcessAlive } from '../gates/processAlive'
import { isSamePath } from '../isSamePath'
import { lastRewording } from '../events/questions'
import { openMatters } from '../events/openMatters'
import { queuedItemsOf } from '../queue/queuedItems'
import { questionAsReworded } from '../events/questions'
import { questionName } from '../events/questions'
import { questionOptions } from '../events/questionOptions'
import { questionTextOf } from '../events/questions'
import { plainTitle } from './markdownHtml'
import { readGateRuns } from '../database/gateRunsTable'
import { readLawBook } from '../laws/lawBookFile'
import { referenceTargetsOf } from './referenceTargets'
import { rowHtml } from './markdownHtml'
import { settlementOf } from '../events/settlement'
import { shortNameOf } from '../works/workNames'
import { shownGateRuns } from '../gates/gateRuns'
import { subtaskNamedIn } from '../works/subtaskNamedIn'
import { subtaskOfRole } from '../works/subtaskOrder'
import { titleHtml } from './markdownHtml'
import { worksFrom } from '../works/workOrigins'

/** How the texts of an answer are made: the words as written, and their HTML. */
export type SiteHtml = {
  /** A title, or a text inside a link or a button. */
  readonly title: (text: string) => SiteText
  readonly text: (text: string) => SiteText
}

/** What the front page and the page of a work are made of, gathered once for an answer. */
export type SiteSources = {
  readonly mainCheckout: string
  readonly reading: ReadingHow
  /** Milliseconds since 1970. */
  readonly now: number
  readonly facts: StatusFacts
  /** What waits to be settled. */
  readonly open: readonly WrittenEvent[]
  readonly targets: ReferenceTargets
  readonly html: SiteHtml
  readonly gates: readonly ShownGateRun[]
  /** The files of the worktrees read for this answer, by the handle of the work. */
  readonly worktreeFiles: ReadonlyMap<string, Promise<SiteFile[] | undefined>>
  readonly pullRequests?: Pick<PullRequestDesk, 'of'>
}

/** How an answer is asked for. */
export type SiteHow = ReadingHow & {
  /** Milliseconds since 1970. */
  readonly now: number
  readonly isAlive?: IsAlive
  /** Without one, no pull request is shown but a merged one. */
  readonly pullRequests?: Pick<PullRequestDesk, 'of'>
}

/** A work or a task as both pages show it. */
export type SiteItemParts = {
  readonly status: WorkStatus | TaskStatus
  readonly row: Omit<SiteWorkRow, 'group' | 'kind' | 'handle'> & {
    readonly kind: 'work' | 'task'
    readonly handle: string
  }
  /** Its agents that run, in the order joined. */
  readonly running: readonly SiteRunningAgent[]
  readonly files: readonly SiteFile[]
}

export type LeftOpenEvent = SiteEventOf<'deferred'> | SiteEventOf<'blocked'> | SiteEventOf<'found'>

/**
 * Gathers, once, what an answer is made of. The worktrees of the works `isShown` takes are read while the status is
 * gathered.
 */
export async function siteSourcesOf(
  mainCheckout: string,
  how: SiteHow,
  isShown: (work: Work) => boolean
): Promise<SiteSources> {
  const { run, readGit, memory, now, pullRequests } = how
  const isAlive = how.isAlive ?? isProcessAlive
  const { laws } = readLawBook(mainCheckout)
  const reading = { run, readGit, memory }
  const worktreeFiles = new Map<string, Promise<SiteFile[] | undefined>>()
  const onWeek = ({ works }: ShownWeek) => {
    for (const work of works.filter(isShown)) {
      worktreeFiles.set(work.handle, keptWorktreeFiles(mainCheckout, work, reading))
    }
  }
  const facts = await keptStatus(mainCheckout, { ...reading, laws, now, isAlive, onWeek })
  const items = [
    ...facts.works.map(({ work }) => {
      return work
    }),
    ...facts.tasks.map(({ task }) => {
      return task
    }),
  ]
  const targets = referenceTargetsOf({ events: facts.events, items, laws })
  return {
    mainCheckout,
    reading,
    now,
    facts,
    open: openMatters(facts.events, laws),
    targets,
    html: {
      title: (text) => {
        return { text, html: titleHtml(text) }
      },
      text: (text) => {
        return { text, html: rowHtml(text, targets) }
      },
    },
    gates: shownGateRuns(readGateRuns(mainCheckout), { now, isAlive }),
    worktreeFiles,
    ...(pullRequests ? { pullRequests } : {}),
  }
}

/** The work or task a status is of. */
export function itemOf(status: WorkStatus | TaskStatus): Work | Task {
  return 'work' in status ? status.work : status.task
}

/** Whether an event is of one of `types`, and so one of their kind. */
export function isOfKind<Type extends WrittenEvent['type']>(...types: readonly Type[]) {
  return (event: WrittenEvent): event is SiteEventOf<Type> => {
    return (types as readonly string[]).includes(event.type)
  }
}

/** Whether an event is something put off, blocked or found. */
export const isLeftOpen = isOfKind('deferred', 'blocked', 'found')

/** A work or a task by its handle, with where it is; only its name when it is not of this week. */
export function linkOfHandle(handle: string, sources: SiteSources): SiteLink {
  const status = [...sources.facts.works, ...sources.facts.tasks].find((one) => {
    return itemOf(one).handle === handle
  })
  const name = shortNameOf(handle)
  return status ? { name, title: sources.html.title(itemOf(status).title), address: name } : { name }
}

/** What a work came from, by the handle of a work, a task or a queued item, or the id of an event. */
export function linkOfOrigin(origin: string, sources: SiteSources): SiteLink | undefined {
  const { events } = sources.facts
  if (/^[wt]-/.test(origin)) {
    return linkOfHandle(origin, sources)
  }
  if (origin.startsWith('b-')) {
    const queued = queuedItemsOf(events).find((item) => {
      return item.handle === origin
    })
    return { name: shortNameOf(origin), ...(queued ? { title: sources.html.title(queued.title) } : {}) }
  }
  const event = events.find((one) => {
    return one.id === origin
  })
  if (!event) {
    return undefined
  }
  const title = sources.html.title(wordsOf(event, events))
  const question = questionName(event)
  if (question !== undefined) {
    const address = sources.targets.get(question)
    return { name: question, title, ...(address === undefined ? {} : { address }) }
  }
  const owner = event.work ?? event.task
  return { name: event.type, title, address: owner ? shortNameOf(owner) : '' }
}

// The words of a thing that stands for itself in a line
function wordsOf(event: WrittenEvent, events: readonly WrittenEvent[]): string {
  switch (event.type) {
    case 'awaiting-owner':
    case 'law-proposal': {
      return questionTextOf(events, event)
    }
    case 'deferred':
    case 'found':
    case 'decision':
    case 'law-broken': {
      return event.what
    }
    case 'blocked': {
      return event.on
    }
    case 'note': {
      return event.text
    }
    case 'law-doubted': {
      return event.missing
    }
    default: {
      return event.type
    }
  }
}

/** A question to the owner as it reads now, its recommended option first, with what settled it. */
export function siteQuestionOf(asked: SiteEventOf<'awaiting-owner'>, sources: SiteSources): SiteQuestion {
  const { facts, html } = sources
  const now = questionAsReworded(facts.events, asked)
  const rewording = lastRewording(facts.events, asked)
  const owner = asked.work ?? asked.task
  const subtasks = facts.works.find((one) => {
    return one.work.handle === asked.work
  })?.subtasks
  const holdsUpSubtask = now.holdsUp && subtasks ? subtaskNamedIn(now.holdsUp, subtasks) : undefined
  const settled = asked.q === undefined ? undefined : findQuestion(facts.events, asked.q)?.settled
  return {
    id: asked.id,
    name: questionName(asked) ?? asked.id,
    question: html.text(now.question),
    ...(now.why ? { why: html.text(now.why) } : {}),
    isAction: now.kind === 'action',
    ...(now.how ? { how: now.how } : {}),
    options: questionOptions(now).map(({ say, means, isPick }) => {
      return { say, means: html.title(means), isPick }
    }),
    ...(now.holdsUp ? { holdsUp: html.text(now.holdsUp) } : {}),
    ...(holdsUpSubtask === undefined ? {} : { holdsUpSubtask }),
    askedAt: asked.at,
    ...(rewording ? { rewordedAt: rewording.at } : {}),
    ...(owner ? { work: linkOfHandle(owner, sources) } : {}),
    ...(settled ? { settled: settledQuestionOf(settled, html) } : {}),
  }
}

function settledQuestionOf(settled: WrittenEvent, html: SiteHtml): NonNullable<SiteQuestion['settled']> {
  const { at, by, how, answer } = settlementOf(settled)
  return { at, by, how, ...(answer === undefined ? {} : { answer: html.text(answer) }) }
}

/** Something put off, blocked or found, with what was done about it. */
export function siteLeftOpenOf(event: LeftOpenEvent, sources: SiteSources): SiteLeftOpen {
  const { facts, html } = sources
  const owner = event.work ?? event.task
  const asked = facts.events.find((one) => {
    return one.type === 'start-asked' && one.event === event.id
  })
  const settling = facts.events.find((one) => {
    return one.type === 'settled' && one.event === event.id
  })
  const note = event.type === 'deferred' ? event.until : event.type === 'found' ? event.where : undefined
  return {
    id: event.id,
    kind: event.type,
    text: html.text(wordsOf(event, facts.events)),
    ...(note === undefined ? {} : { note: plainTitle(note) }),
    at: event.at,
    ...(owner ? { work: linkOfHandle(owner, sources) } : {}),
    ...(asked ? { startAskedAt: asked.at } : {}),
    startedAs: worksFrom(facts.events, new Set([event.id])).map((work) => {
      return linkOfHandle(work.handle, sources)
    }),
    ...(settling ? { settled: { at: settling.at, how: settlementOf(settling).how } } : {}),
  }
}

/** A note or a decision as it was said. */
export function siteSaidOf(event: SiteEventOf<'note'> | SiteEventOf<'decision'>, sources: SiteSources): SiteSaid {
  const { id, at, by } = event
  const { text } = sources.html
  return event.type === 'note'
    ? { id, at, by, kind: 'note', text: text(event.text) }
    : { id, at, by, kind: 'decision', who: event.who, what: text(event.what), why: text(event.why) }
}

/** A run of a gate as a page shows it. */
export function siteGateOf({ run, outcome }: ShownGateRun): SiteGate {
  const { seq, gate, startedAt, endedAt } = run
  return { run: seq, gate, outcome, startedAt, ...(endedAt ? { endedAt } : {}) }
}

/** Whether a run is of the main checkout, not of a worktree. */
export function isOfMainCheckout(run: GateRun, mainCheckout: string): boolean {
  return isSamePath(run.checkout, mainCheckout)
}

/**
 * Those of `agents` that run, each with its step and what it waits for, and the gates each started: a run is of the agent
 * whose step began last before it, else of the one that joined last. With no agent running, the last of the runs is of
 * none.
 */
export function runningAgentsOf(
  agents: readonly AgentStatus[],
  of: {
    readonly subtasks?: readonly DefinedSubtask[]
    readonly gates?: readonly ShownGateRun[]
    /** A lookup's role is what it was sent to do. */
    readonly isLookup?: boolean
  }
): { readonly running: readonly SiteRunningAgent[]; readonly gate?: SiteGate } {
  // A running one, and no other, has a step
  const running = agents.filter((agent) => {
    return agent.step !== undefined
  })
  const gates = of.gates ?? []
  const gateOfAgent = new Map(
    gates.flatMap((shown) => {
      const owner = agentOfRun(running, shown.run)
      return owner ? [[owner.id, siteGateOf(shown)] as const] : []
    })
  )
  const unowned = running.length === 0 ? gates.at(-1) : undefined
  return {
    running: running.map((agent) => {
      const model = agent.model ?? modelOfRole(agent.role, of.subtasks ?? [])
      const what = agent.what ?? (of.isLookup ? agent.role : undefined)
      // Each has one: it was filtered by that
      const step = agent.step!
      const gate = gateOfAgent.get(agent.id)
      return {
        id: agent.id,
        ...(model ? { model } : {}),
        ...(what ? { what } : {}),
        joinedAt: agent.joinedAt,
        step: { what: step.what, since: step.since, dot: step.dot ?? 'blue' },
        ...(step.wait ? { wait: { on: shortWaitTarget(step.wait), since: step.waitSince ?? step.since } } : {}),
        ...(gate ? { gate } : {}),
      }
    }),
    ...(unowned ? { gate: siteGateOf(unowned) } : {}),
  }
}

// The model of an agent of before: that of the subtask its role names
function modelOfRole(role: string, subtasks: readonly DefinedSubtask[]): string | undefined {
  const named = subtaskOfRole(role)
  return named?.kind === 'subtask'
    ? subtasks.find((subtask) => {
        return subtask.n === named.n
      })?.model
    : undefined
}

// `gate w-55`, the work by its short name
function shortWaitTarget(target: string): string {
  const [kind = '', name = ''] = target.split(' ')
  return name.startsWith('w-') ? `${kind} ${shortNameOf(name)}` : target
}

function agentOfRun(running: readonly AgentStatus[], run: GateRun): AgentStatus | undefined {
  const sinceOf = (agent: AgentStatus) => {
    return agent.step?.since ?? ''
  }
  const before = running.filter((agent) => {
    return sinceOf(agent) <= run.startedAt
  })
  const lastBefore = before.toSorted((one, other) => {
    return sinceOf(one).localeCompare(sinceOf(other))
  })
  const lastJoined = running.toSorted((one, other) => {
    return one.joinedAt.localeCompare(other.joinedAt)
  })
  return lastBefore.at(-1) ?? lastJoined.at(-1)
}

/** A work or a task with its row, its running agents and its files. */
export async function siteItemOf(status: WorkStatus | TaskStatus, sources: SiteSources): Promise<SiteItemParts> {
  const item = itemOf(status)
  const work = 'work' in status ? status : undefined
  const { running, gate } = runningAgentsOf(status.agents, {
    ...(work ? { subtasks: work.definition?.subtasks ?? [], gates: gatesOfWork(item.handle, sources) } : {}),
  })
  const files = await filesOfStatus(status, sources)
  const pullRequest = work ? pullRequestOf(work, sources) : undefined
  const signs = status.agents.map((agent) => {
    return agent.lastSignAt
  })
  return {
    status,
    running,
    files,
    row: {
      kind: item.kind,
      name: shortNameOf(item.handle),
      handle: item.handle,
      title: sources.html.title(item.title),
      isAt: isAtOf(status, sources),
      waitsOn: openQuestionsOf(item.handle, sources),
      isBlocked: status.blockedOn.length > 0,
      agentCount: running.length,
      fileCount: files.length,
      ...(work?.branch ? { branch: work.branch } : {}),
      ...(pullRequest ? { pullRequest } : {}),
      changedAt: [status.newsAt, ...signs].toSorted().at(-1) ?? status.newsAt,
      ...(gate ? { gate } : {}),
    },
  }
}

// The gates run on the branch of a work, in its worktree
function gatesOfWork(handle: string, sources: SiteSources): ShownGateRun[] {
  return sources.gates.filter(({ run }) => {
    return run.branch === handle && !isOfMainCheckout(run, sources.mainCheckout)
  })
}

// Of an open work with its worktree from that, else from its commits
async function filesOfStatus(status: WorkStatus | TaskStatus, sources: SiteSources): Promise<SiteFile[]> {
  const { mainCheckout, reading } = sources
  const inWorktree = await sources.worktreeFiles.get(itemOf(status).handle)
  return inWorktree ?? filesOfCommitsWithCounts(status.commits, mainCheckout, reading.readGit)
}

// Only a work with an owner review has one: the merged one by its merge commit,
// else what GitHub was last asked
function pullRequestOf(status: WorkStatus, sources: SiteSources): SitePullRequest | undefined {
  if (!hasOwnerReview(status.definition)) {
    return undefined
  }
  const { repo } = sources.facts
  const number = status.mergedPullRequest
  if (number !== undefined && repo) {
    return { number, url: `https://github.com/${repo}/pull/${number}`, state: 'merged' }
  }
  return status.work.closed ? undefined : sources.pullRequests?.of(status.work.handle, sources.now)
}

function isAtOf(status: WorkStatus | TaskStatus, sources: SiteSources): SiteIsAt {
  const ended = endIsAt(status, sources)
  if (ended) {
    return ended
  }
  if (status.hold) {
    return holdIsAt(status.hold, sources.now)
  }
  return 'work' in status ? stageIsAt(status, sources) : { at: 'task' }
}

function endIsAt(status: WorkStatus | TaskStatus, sources: SiteSources): SiteIsAt | undefined {
  const { closed, handle } = itemOf(status)
  if (!closed) {
    return undefined
  }
  const landed = sources.facts.events.findLast((event) => {
    return event.type === 'work-landed' && event.work === handle
  })
  return {
    at: 'end',
    outcome: closed.outcome,
    closedAt: closed.at,
    ...(landed?.type === 'work-landed' ? { landedAs: landed.head } : {}),
  }
}

function holdIsAt(hold: Hold, now: number): SiteIsAt {
  const { until, startAskedAt } = hold
  return {
    at: 'hold',
    until: plainTitle(until),
    isDue: isHoldDue(hold, now),
    ...(startAskedAt ? { startAskedAt } : {}),
  }
}

function stageIsAt({ stage, definition }: WorkStatus, sources: SiteSources): SiteIsAt {
  switch (stage.kind) {
    case 'plan': {
      return { at: 'plan' }
    }
    case 'no-definition': {
      return { at: 'no-definition', problems: stage.problems }
    }
    case 'subtask': {
      if (stage.isRunByLanding) {
        return { at: 'landing' }
      }
      const { n, kind, title } = stage.subtask
      const of = definition?.subtasks.length ?? n
      return { at: 'subtask', n, of, kind, title: sources.html.title(title) }
    }
    // A work that is held or closed is said so before its stage is asked
    default: {
      return { at: 'landing' }
    }
  }
}

function openQuestionsOf(handle: string, sources: SiteSources): string[] {
  return sources.open.filter(isOfKind('awaiting-owner')).flatMap((asked) => {
    const name = questionName(asked)
    return (asked.work ?? asked.task) === handle && name !== undefined ? [name] : []
  })
}
