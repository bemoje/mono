/**
 * The Inbox as rows: what waits on the owner, the open works, the open tasks, who is running or ended without a
 * report, and what is left open (put off, blocked, found), each row one thing of the site's data with the words of its columns. Pure: the
 * same facts and time give the same rows.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteTask } from '../../../src/server/siteFacts'
import type { SiteWork } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import type { WorkOrTaskPlace } from './workNames'
import type { SubtaskProgress } from './workLook'
import type { ListChip } from './listChips'
import type { Mark } from './look'
import type { Tone } from './look'
import { workLook } from './workLook'
import { stageWords } from './workLook'
import { subtaskProgress } from './workLook'
import { AGENT_LOOK } from './agentLook'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { agentTitle } from './agentLook'
import { workAgentState } from './workLook'
import { workOrTaskNameOf } from './workNames'
import { questionLabel } from './questionNames'
import { questionRowName } from './questionNames'
import { shortWorkOrTaskName } from './workNames'
import { lineTotals } from './fileChanges'
import { shortenedText } from '../../../src/shortenedText'

export type InboxGroup = 'works' | 'tasks' | 'running' | 'needs' | 'left'

/** The groups of the Inbox, in the order the list shows them and the keys move through them. */
export const INBOX_GROUPS: readonly { readonly id: InboxGroup; readonly title: string; readonly note?: string }[] =
  [
    { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
    { id: 'works', title: 'Works' },
    { id: 'tasks', title: 'Tasks', note: 'the open ones' },
    { id: 'running', title: 'Running', note: 'and those that ended without a report' },
    { id: 'left', title: 'Left open', note: 'put off, blocked, found: oldest first' },
  ]

/** Which group a chip shows: none narrows nothing; Left open has no chip. */
export type InboxChip = '' | Exclude<InboxGroup, 'left'>

/** The chips of the Inbox, in the order of its groups: what each narrows to, and its words. */
export const INBOX_CHIPS: readonly ListChip<InboxChip>[] = [
  { id: '', label: 'Everything' },
  ...INBOX_GROUPS.flatMap(({ id, title }) => {
    return id === 'left' ? [] : [{ id, label: title }]
  }),
]

/** The one thing of the site's data a row stands for. */
/** A thing that stays open until someone settles it, and that waits on nobody in particular. */
export type LeftOpenEvent = SiteEventOf<'deferred'> | SiteEventOf<'blocked'> | SiteEventOf<'found'>

export type InboxThing =
  | { readonly kind: 'question'; readonly question: SiteQuestion }
  | { readonly kind: 'proposal'; readonly event: SiteEventOf<'law-proposal'> }
  | { readonly kind: 'doubt'; readonly event: SiteEventOf<'law-doubted'> }
  | { readonly kind: 'breach'; readonly event: SiteEventOf<'law-broken'> }
  | { readonly kind: 'leftOpen'; readonly event: LeftOpenEvent }
  | { readonly kind: 'agent'; readonly agent: SiteAgent; readonly work?: string }
  | { readonly kind: 'work'; readonly work: SiteWork }
  | { readonly kind: 'task'; readonly task: SiteTask }

export type InboxRow = {
  /** What the address and the aria ids go by: `Q21`, an event's id, an agent's id, `w-12`, `t-3`. */
  readonly name: string
  /** What the first column says, and `y` copies: `Q21`, `LAW-5`, `builder`, `w-12`, `t-3`, `1`. */
  readonly label: string
  readonly group: InboxGroup
  readonly tone: Tone
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** The name of its work or task, `w-12`, `t-3`, or none. */
  readonly workName: WorkOrTaskPlace | ''
  /** The handle of its work or task, or none. */
  readonly workHandle: string
  /** The time its last column counts from. */
  readonly at: string
  /** Left open: shown dim. */
  readonly isDim: boolean
  /** It waits on the owner: it is in Needs you. */
  readonly needsYou: boolean
  /** An agent's files, as its activity counts them. */
  readonly changes?: { readonly files: number; readonly plus: number; readonly minus: number }
  /** A work's subtasks done of all; none with no plan. */
  readonly progress?: SubtaskProgress
  /** A work's stage in a few words: `subtask 2 of 3`, `your review`. */
  readonly stage?: string
  readonly thing: InboxThing
}

type RowDraft = Omit<InboxRow, 'needsYou' | 'isDim'> & { readonly isDim?: boolean; readonly rank?: number }

/** What waits longest first. */
function byRankThenAge(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || a.at.localeCompare(b.at)
}

/** What came in last first. */
function byRankThenNewest(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || b.at.localeCompare(a.at)
}

/** A row's work or task, by the handle an event or an agent names. */
function workOfRow(handle: string | undefined): Pick<InboxRow, 'workName' | 'workHandle'> {
  return { workName: shortWorkOrTaskName(handle), workHandle: handle ?? '' }
}

/** How a question waits on the owner: what its pill says, and how high it ranks. */
function questionStanding(asked: SiteEventOf<'awaiting-owner'>): { readonly pill: string; readonly rank: number } {
  if (asked.holdsUp) {
    return { pill: 'holds up', rank: 0 }
  }
  return asked.kind === 'action' ? { pill: 'you do', rank: 2 } : { pill: 'decide', rank: 1 }
}

function questionRow(question: SiteQuestion): RowDraft {
  const { asked } = question
  const { pill, rank } = questionStanding(asked)
  return {
    name: questionRowName(asked),
    label: questionLabel(asked),
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill,
    title: asked.question,
    ...workOfRow(asked.work ?? asked.task),
    at: asked.at,
    rank,
    thing: { kind: 'question', question },
  }
}

function proposalRow(event: SiteEventOf<'law-proposal'>): RowDraft {
  return {
    name: questionRowName(event),
    label: questionLabel(event),
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill: `${event.change} law?`,
    title: event.text,
    ...workOfRow(event.work ?? event.task),
    at: event.at,
    rank: 5,
    thing: { kind: 'proposal', event },
  }
}

function lawMatterRow(event: SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'>, facts: SiteFacts): RowDraft {
  const law = facts.laws.find((one) => {
    return one.number === event.law
  })
  const isDoubt = event.type === 'law-doubted'
  const base = {
    name: event.id,
    label: `LAW-${event.law}`,
    group: 'needs',
    tone: isDoubt ? 'doubt' : 'err',
    mark: 'dot',
    pill: isDoubt ? 'in doubt' : 'broken',
    title: law?.law ?? (isDoubt ? event.missing : event.what),
    ...workOfRow(event.work ?? event.task),
    at: event.at,
    rank: isDoubt ? 3 : 4,
  } as const
  return event.type === 'law-doubted'
    ? { ...base, thing: { kind: 'doubt', event } }
    : { ...base, thing: { kind: 'breach', event } }
}

/** The most of what is left open a row's label keeps: it names the row in its first column, the gone notice and a copy. */
const LEFT_OPEN_LABEL_MAX_LENGTH = 40

/** What a thing left open says of itself, by its type: its pill, its title, and what its label is made from. */
function leftOpenWords(event: LeftOpenEvent): {
  readonly pill: string
  readonly title: string
  readonly label: string
} {
  switch (event.type) {
    case 'deferred': {
      return { pill: 'put off', title: `${event.what}, until ${event.until}`, label: event.what }
    }
    case 'blocked': {
      return { pill: 'blocked', title: `Blocked on ${event.on}`, label: event.on }
    }
    case 'found': {
      return { pill: 'found', title: `${event.where}: ${event.what}`, label: event.what }
    }
  }
}

function leftOpenRow(event: LeftOpenEvent): RowDraft {
  const { pill, title, label } = leftOpenWords(event)
  return {
    name: event.id,
    label: shortenedText(label.replace(/\s+/g, ' ').trim(), LEFT_OPEN_LABEL_MAX_LENGTH),
    group: 'left',
    tone: 'idle',
    mark: 'ring',
    pill,
    title,
    ...workOfRow(event.work ?? event.task),
    at: event.at,
    isDim: true,
    thing: { kind: 'leftOpen', event },
  }
}

function needsRows(facts: SiteFacts): RowDraft[] {
  const { questions, proposals, doubts, breaches } = facts.open
  return [
    ...questions.map(questionRow),
    ...proposals.map(proposalRow),
    ...[...doubts, ...breaches].map((event) => {
      return lawMatterRow(event, facts)
    }),
  ].sort(byRankThenAge)
}

/** Everything put off, blocked or found that is still open, the oldest first. */
function leftOpenRows(facts: SiteFacts): RowDraft[] {
  const { putOff, blocked, found } = facts.open
  return [...putOff, ...blocked, ...found].map(leftOpenRow).sort(byRankThenAge)
}

function runningRows(facts: SiteFacts, now: number): RowDraft[] {
  const open = [...facts.works, ...facts.tasks].filter((item) => {
    return !item.closed
  })
  return open
    .flatMap((item) => {
      return item.agents.map((agent): AgentOfWork => {
        return { agent, work: item.handle }
      })
    })
    .flatMap((ofWork) => {
      return agentStateAt(ofWork.agent, now) === 'reported' ? [] : [agentRow(ofWork, facts, now)]
    })
    .sort(byRankThenNewest)
}

/** An agent, and the handle of its work or task. */
type AgentOfWork = { readonly agent: SiteAgent; readonly work: string }

function agentRow(ofWork: AgentOfWork, facts: SiteFacts, now: number): RowDraft {
  const { agent, work } = ofWork
  const state = agentStateAt(agent, now)
  const isRunning = state === 'running'
  const changes = isRunning ? agentChanges(facts, agent) : undefined
  return {
    name: agent.id,
    label: agent.role,
    group: 'running',
    ...AGENT_LOOK[state],
    mark: 'dot',
    title: agentTitle(agent, facts, now),
    ...workOfRow(work),
    at: agent.lastSignAt,
    ...(changes ? { changes } : {}),
    rank: isRunning ? 0 : 1,
    thing: { kind: 'agent', agent, work },
  }
}

function agentChanges(facts: SiteFacts, agent: SiteAgent): InboxRow['changes'] {
  const files = facts.live[agent.id]?.files ?? []
  return files.length === 0 ? undefined : { files: files.length, ...lineTotals(files) }
}

/** The open works or tasks of one kind, as rows of their group. */
function openRowsOfKind(kind: SiteWorkOrTask['kind']): (facts: SiteFacts, now: number) => RowDraft[] {
  return (facts, now) => {
    return [...facts.works, ...facts.tasks]
      .filter((item) => {
        return item.kind === kind && !item.closed
      })
      .map((item) => {
        return workOrTaskRow(item, now)
      })
  }
}

function workOrTaskRow(item: SiteWorkOrTask, now: number): RowDraft {
  const state = workAgentState(item, now)
  const progress = subtaskProgress(item)
  const { pill, tone, mark } = workLook(item, state, progress)
  const name = workOrTaskNameOf(item)
  return {
    name,
    label: name,
    group: item.kind === 'work' ? 'works' : 'tasks',
    tone,
    mark,
    pill,
    title: item.title,
    workName: '',
    workHandle: item.handle,
    at: item.newsAt,
    ...(progress ? { progress } : {}),
    ...(item.kind === 'work' ? { stage: stageWords(item) } : {}),
    thing: item.kind === 'work' ? { kind: 'work', work: item } : { kind: 'task', task: item },
  }
}

const ROWS_OF_GROUP: Readonly<Record<InboxGroup, (facts: SiteFacts, now: number) => RowDraft[]>> = {
  works: openRowsOfKind('work'),
  tasks: openRowsOfKind('task'),
  running: runningRows,
  needs: needsRows,
  left: leftOpenRows,
}

/**
 * Every row of the Inbox, in the order of its groups (`INBOX_GROUPS`).
 *
 * @param now - Milliseconds since the epoch.
 */
export function inboxRows(facts: SiteFacts, now: number): InboxRow[] {
  return INBOX_GROUPS.flatMap((group) => {
    return ROWS_OF_GROUP[group.id](facts, now)
  }).map(({ rank: _rank, isDim, ...draft }) => {
    return { ...draft, isDim: isDim ?? false, needsYou: draft.group === 'needs' }
  })
}

/** The names of every row of the Inbox: what the address may select. */
export function inboxRowNames(facts: SiteFacts): string[] {
  // The names are of the things, not of the time: any time gives them
  return inboxRows(facts, 0).map((row) => {
    return row.name
  })
}
