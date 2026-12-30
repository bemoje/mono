import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { WorkOrTaskName } from './workNames'
import type { ListChip } from './listChips'
import type { Mark } from './look'
import type { Tone } from './look'
import { AGENT_LOOK } from './agentLook'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { agentTitle } from './agentLook'
import { questionLabel } from './questionNames'
import { questionRowName } from './questionNames'
import { shortWorkOrTaskName } from './workNames'
import { workOrTaskNameOf } from './workNames'
import { lineTotals } from './fileChanges'
import { shortenedText } from '../../../src/shortenedText'

export type InboxGroup = 'running' | 'needs' | 'left'

/** The groups of the Inbox, in the order the list shows them and the keys move through them. */
export const INBOX_GROUPS: readonly { readonly id: InboxGroup; readonly title: string; readonly note?: string }[] =
  [
    { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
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

/** A thing that stays open until someone settles it, and that waits on nobody in particular. */
export type LeftOpenEvent = SiteEventOf<'deferred'> | SiteEventOf<'blocked'> | SiteEventOf<'found'>

/** The one thing of the site's data a row stands for. */
export type InboxThing =
  | { readonly kind: 'question'; readonly question: SiteQuestion }
  | { readonly kind: 'proposal'; readonly event: SiteEventOf<'law-proposal'> }
  | { readonly kind: 'doubt'; readonly event: SiteEventOf<'law-doubted'> }
  | { readonly kind: 'breach'; readonly event: SiteEventOf<'law-broken'> }
  | { readonly kind: 'leftOpen'; readonly event: LeftOpenEvent }
  /** An agent, with the handle of its work or task: empty for a lookup, an agent of neither. */
  | { readonly kind: 'agent'; readonly agent: SiteAgent; readonly work: string }

export type InboxRow = {
  /** What the address and the aria ids go by: Q21, an event's id, an agent's id. */
  readonly name: string
  /**
   * What the first column says, and the copy key copies: Q21, `LAW-5`, `t-3`, the name of an agent's work or task,
   * lookup for an agent of neither, `1`.
   */
  readonly label: string
  readonly group: InboxGroup
  readonly tone: Tone
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** The name of its work or task, `w-12`, `t-3`, or none; an agent's has it as its label. */
  readonly workName: WorkOrTaskName | ''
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
  /** An agent of a work: its role, `subtask-2`. */
  readonly role?: string
  /** What an agent does, said after its work's or task's title. */
  readonly detail?: string
  readonly thing: InboxThing
}

type RowDraft = Omit<InboxRow, 'needsYou' | 'isDim'> & { readonly isDim?: boolean; readonly rank?: number }

// What waits longest first.
function byRankThenAge(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || a.at.localeCompare(b.at)
}

// What came in last first.
function byRankThenNewest(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || b.at.localeCompare(a.at)
}

// A row's work or task, by the handle an event or an agent names.
function workOfRow(handle: string | undefined): Pick<InboxRow, 'workName' | 'workHandle'> {
  return { workName: shortWorkOrTaskName(handle), workHandle: handle ?? '' }
}

// How a question waits on the owner: what its pill says, and how high it ranks.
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

// The most of what is left open a row's label keeps: it names the row in its
// first column, the gone notice and a copy.
const LEFT_OPEN_LABEL_MAX_LENGTH = 40

// What a thing left open says of itself, by its type: its pill, its title, and
// what its label is made from.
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

// Everything put off, blocked or found that is still open, the oldest first.
function leftOpenRows(facts: SiteFacts): RowDraft[] {
  const { putOff, blocked, found } = facts.open
  return [...putOff, ...blocked, ...found].map(leftOpenRow).sort(byRankThenAge)
}

function runningRows(facts: SiteFacts, now: number): RowDraft[] {
  const lookups = facts.lookups.flatMap((agent) => {
    return agentStateAt(agent, now) === 'running' ? [lookupRow(agent, facts, now)] : []
  })
  const ofWorksAndTasks = [...facts.works, ...facts.tasks]
    .filter((item) => {
      return !item.closed
    })
    .flatMap((item) => {
      return item.agents.flatMap((agent) => {
        return agentStateAt(agent, now) === 'reported' ? [] : [agentRow(agent, item, facts, now)]
      })
    })
  return [...ofWorksAndTasks, ...lookups].sort(byRankThenNewest)
}

// An agent of no work, running: what it was sent to do, then what it does.
function lookupRow(agent: SiteAgent, facts: SiteFacts, now: number): RowDraft {
  const changes = agentChanges(facts, agent)
  return {
    name: agent.id,
    label: 'lookup',
    group: 'running',
    ...AGENT_LOOK.running,
    mark: 'dot',
    title: agent.role,
    detail: agentTitle(agent, facts, now),
    ...workOfRow(undefined),
    at: agent.lastSignAt,
    ...(changes ? { changes } : {}),
    rank: 0,
    thing: { kind: 'agent', agent, work: '' },
  }
}

// An agent is one row with its work or task: its name, its title, then what the
// agent does.
function agentRow(agent: SiteAgent, item: SiteWorkOrTask, facts: SiteFacts, now: number): RowDraft {
  const state = agentStateAt(agent, now)
  const isRunning = state === 'running'
  const changes = isRunning ? agentChanges(facts, agent) : undefined
  return {
    name: agent.id,
    label: workOrTaskNameOf(item),
    group: 'running',
    ...AGENT_LOOK[state],
    mark: 'dot',
    title: item.title,
    detail: agentTitle(agent, facts, now),
    ...(item.kind === 'work' ? { role: agent.role } : {}),
    workName: '',
    workHandle: item.handle,
    at: agent.lastSignAt,
    ...(changes ? { changes } : {}),
    rank: isRunning ? 0 : 1,
    thing: { kind: 'agent', agent, work: item.handle },
  }
}

function agentChanges(facts: SiteFacts, agent: SiteAgent): InboxRow['changes'] {
  const files = facts.live[agent.id]?.files ?? []
  return files.length === 0 ? undefined : { files: files.length, ...lineTotals(files) }
}

const ROWS_OF_GROUP: Readonly<Record<InboxGroup, (facts: SiteFacts, now: number) => RowDraft[]>> = {
  running: runningRows,
  needs: needsRows,
  left: leftOpenRows,
}

/**
 * Every row of the Inbox, in the order of its groups: what waits on the owner, who is running or ended without a
 * report, and what is left open (put off, blocked, found). Each row is one thing of the site's data with the words
 * of its columns. The same facts and time give the same rows.
 */
export function inboxRows(
  facts: SiteFacts,
  /** Milliseconds since the epoch. */
  now: number
): InboxRow[] {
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
