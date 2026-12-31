import type { SiteCommit } from '../../../src/server/siteFacts'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { WorkOrTaskName } from './workNames'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { RunEvents } from './agentRuns'
import type { Mark } from './look'
import type { Tone } from './look'
import { agentRunsOf } from './agentRuns'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { gatedNameOf } from '../../../src/works/gatePasses'
import { clockTime } from './times'
import { localDay } from './times'
import { workOrTaskOfHandle } from './workNames'
import { questionLabel } from './questionNames'
import { shortWorkOrTaskName } from './workNames'
import { shortSha } from './workNames'
import { settledHowWords } from './settlements'
import { shortSpan } from './times'
import { getOrCreate } from '@bemoje/object/getOrCreate'

export type ActivityKind = 'question' | 'decision' | 'agent' | 'commit' | 'law' | 'note' | 'other'

// An agent's run: sent, joined, reported.
type AgentRun = {
  readonly role: string
  /** The agent's ID; none for one that never joined. */
  readonly agent?: string
  readonly sentAt: string
  readonly reportedAt?: string
}

export type ActivityRow = {
  /**
   * What the address and the aria ids go by, and the copy key copies: the id of its first event, or a commit's
   * hash.
   */
  readonly name: string
  readonly kind: ActivityKind
  readonly tone: Tone
  readonly mark: Mark | ''
  readonly pill: string
  /** Bold, or a hash in mono, before the text: Q21, `LAW-5`, builder, a hash. */
  readonly lead?: string
  readonly isLeadMono: boolean
  readonly text: string
  /** A quieter line after the text. */
  readonly note?: string
  /** The thing in one line, whole: what the pane leads with. */
  readonly headline: string
  /** The handle of its work or task, or none. */
  readonly workHandle: string
  /** The name of its work or task, `w-12`, `t-3`, or none. */
  readonly workName: WorkOrTaskName | ''
  readonly at: string
  /** The time in milliseconds since the epoch: what the rows are sorted by. */
  readonly atMs: number
  /** Its local day, `2026-12-13`: what it is grouped under. */
  readonly day: string
  readonly isDim: boolean
  /** The events behind the line, oldest first; none for a commit. */
  readonly events: readonly SiteEvent[]
  readonly commit?: SiteCommit
  readonly run?: AgentRun
  /** Every word of it, small, for finding. */
  readonly search: string
}

type ActivityLook = Pick<ActivityRow, 'kind' | 'tone' | 'mark' | 'pill' | 'text' | 'headline'> & {
  readonly lead?: string
  readonly note?: string
  readonly isDim?: boolean
}

type SettledEvent = SiteEventOf<'settled'>

const SETTLED_PILL: Readonly<Record<string, string>> = {
  'answered': 'answer',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'law made',
  'refused': 'refused',
}
const UNHAPPY_OUTCOMES = new Set(['dropped', 'refused'])
const SEARCH_TEXT_MAX_LENGTH = 6000

function textOfValue(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  return Array.isArray(value) ? value.map(textOfValue).join(' ') : typeof value === 'number' ? String(value) : ''
}

function firstLine(text: string | undefined): string {
  return (
    (text ?? '')
      .split(/\r?\n/)
      .map((line) => {
        return line.trim()
      })
      .find((line) => {
        return line && !line.startsWith('```')
      }) ?? ''
  )
}

function withSettlement(base: ActivityLook, settled: SettledEvent | undefined): ActivityLook {
  if (!settled) {
    return base
  }
  const isGood = !UNHAPPY_OUTCOMES.has(settled.how)
  const said = `${settledHowWords(settled.how)}${settled.answer ? `: ${settled.answer}` : ''}`
  return {
    ...base,
    tone: isGood ? 'done' : 'idle',
    mark: isGood ? 'dot' : 'ring',
    isDim: false,
    ...(base.kind === 'question'
      ? { pill: SETTLED_PILL[settled.how] ?? settled.how, text: said, note: base.text }
      : { note: [base.note, said].filter(Boolean).join(', ') }),
  }
}

function questionLook(
  asked: SiteEventOf<'awaiting-owner'>,
  reworded: readonly SiteEventOf<'question-reworded'>[]
): ActivityLook {
  const question =
    reworded.findLast((one) => {
      return one.question !== undefined
    })?.question ?? asked.question
  return {
    kind: 'question',
    tone: 'attn',
    mark: 'dot',
    pill: 'question',
    lead: questionLabel(asked),
    text: question,
    headline: question,
  }
}

function proposalLook(event: SiteEventOf<'law-proposal'>): ActivityLook {
  const verb = {
    new: 'proposes a new law',
    change: `proposes to change LAW-${event.law}`,
    repeal: `proposes to repeal LAW-${event.law}`,
  }
  return {
    kind: 'law',
    tone: 'attn',
    mark: 'dot',
    pill: 'law',
    lead: questionLabel(event),
    text: `${verb[event.change]}: ${event.text}`,
    headline: event.text,
  }
}

function lawLook(event: SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'>): ActivityLook {
  const isDoubt = event.type === 'law-doubted'
  const said = isDoubt ? event.missing : event.what
  return {
    kind: 'law',
    tone: isDoubt ? 'doubt' : 'err',
    mark: 'dot',
    pill: 'law',
    lead: `LAW-${event.law}`,
    text: `${isDoubt ? 'in doubt' : 'broken'}: ${said}`,
    headline: `LAW-${event.law} ${isDoubt ? 'in doubt' : 'broken'}: ${said}`,
  }
}

function otherLook(pill: string, text: string, tone: Tone = 'idle'): ActivityLook {
  return { kind: 'other', tone, mark: '', pill, text, headline: text }
}

function workTitle(handle: string | undefined, facts: SiteFacts): string {
  return workOrTaskOfHandle(facts, handle)?.title ?? handle ?? ''
}

// The title of the work or task an event is of, else the handle of its queued
// item.
function itemTitle(event: SiteEvent, facts: SiteFacts): string {
  const queued = 'queued' in event ? event.queued : undefined
  return workTitle(event.work ?? event.task ?? queued, facts)
}

// The first field of a type the table names, for a type this file does not
// know.
function firstFieldOf(event: SiteEvent, facts: SiteFacts): string {
  const names = Object.keys(facts.eventFields[event.type] ?? {})
  const fields = fieldsOfEvent(event)
  const name = names.find((one) => {
    return textOfValue(fields[one])
  })
  return name ? textOfValue(fields[name]) : event.type
}

// An event's fields by name, for reading a field the table names.
function fieldsOfEvent(event: SiteEvent): Readonly<Record<string, unknown>> {
  // The cast holds because an event is a plain object of fields: JSON from the
  // server
  return event as unknown as Readonly<Record<string, unknown>>
}

function lookOfEvent(event: SiteEvent, facts: SiteFacts): ActivityLook {
  switch (event.type) {
    case 'decision': {
      const note = `by ${event.who === 'owner' ? 'you' : 'the lead'}: ${event.why}`
      return {
        kind: 'decision',
        tone: 'idle',
        mark: '',
        pill: 'decision',
        text: event.what,
        note,
        headline: event.what,
      }
    }
    case 'note': {
      return { kind: 'note', tone: 'idle', mark: '', pill: 'note', text: event.text, headline: event.text }
    }
    case 'found': {
      return {
        kind: 'note',
        tone: 'idle',
        mark: '',
        pill: 'found',
        text: event.what,
        note: `in ${event.where}`,
        headline: event.what,
      }
    }
    case 'blocked': {
      const text = `blocked on ${event.on}`
      return { kind: 'note', tone: 'quiet', mark: 'dot', pill: 'blocked', text, headline: text }
    }
    case 'deferred': {
      return {
        kind: 'other',
        tone: 'idle',
        mark: 'ring',
        pill: 'put off',
        text: event.what,
        note: `until ${event.until}`,
        headline: `${event.what}, until ${event.until}`,
        isDim: true,
      }
    }
    case 'held': {
      return { ...otherLook('held', `${itemTitle(event, facts)}, until ${event.until}`), mark: 'ring' }
    }
    case 'queued': {
      return { ...otherLook('queued', event.title), mark: 'ring', note: `starts with ${event.start}` }
    }
    case 'start-asked': {
      return otherLook('start asked', itemTitle(event, facts))
    }
    case 'started': {
      const became = event.queued && (event.work ?? event.task)
      return otherLook('started', became ? `${event.queued} as ${became}` : itemTitle(event, facts))
    }
    case 'law-proposal': {
      return proposalLook(event)
    }
    case 'law-doubted':
    case 'law-broken': {
      return lawLook(event)
    }
    case 'work-opened': {
      return otherLook('opened', event.title)
    }
    case 'work-closed': {
      const text = `${workTitle(event.work, facts)}, ${event.outcome === 'done' ? 'done' : 'given up'}`
      return otherLook('closed', text, 'done')
    }
    case 'work-landed': {
      return otherLook('landed', workTitle(event.work, facts), 'done')
    }
    case 'task-opened': {
      return otherLook('opened', event.title)
    }
    case 'task-closed': {
      const text = `${workTitle(event.task, facts)}, ${event.outcome === 'done' ? 'done' : 'given up'}`
      return otherLook('closed', text, 'done')
    }
    case 'subtask-done': {
      const subtask = event.subtask === undefined ? 'A subtask' : `Subtask ${event.subtask}`
      return otherLook('subtask', `${subtask} done: ${event.why}`, 'done')
    }
    case 'commit-placed': {
      const subtask = event.subtask === undefined ? 'no subtask' : `subtask ${event.subtask}`
      return otherLook('placed', `${shortSha(event.commit)} placed on ${subtask}`)
    }
    case 'gate-passed': {
      return otherLook('gate passed', `yarn ${event.gate} on ${gatedNameOf(event)}`, 'done')
    }
    case 'session-started': {
      return { ...otherLook('session', `A session began: ${event.how}`), kind: 'agent', isDim: true }
    }
    case 'agent-dispatched': {
      return {
        ...otherLook('agent', `sent: ${event.what}`),
        kind: 'agent',
        tone: 'run',
        mark: 'dot',
        lead: event.role ?? event.kind ?? 'agent',
      }
    }
    case 'agent-joined':
    case 'agent-reported': {
      const text =
        event.type === 'agent-joined' ? `joined: ${event.what ?? event.role}` : `reported: ${firstLine(event.did)}`
      return {
        ...otherLook('agent', text),
        kind: 'agent',
        lead: event.type === 'agent-joined' ? event.role : 'agent',
      }
    }
    case 'question-reworded': {
      return otherLook('reworded', `${event.of}: ${event.question ?? 'said anew'}`)
    }
    case 'settled': {
      return otherLook('settled', `${settledHowWords(event.how)}${event.answer ? `: ${event.answer}` : ''}`)
    }
    default: {
      // A question (its look is made apart), or a type a newer server records
      return otherLook(event.type, firstFieldOf(event, facts))
    }
  }
}

function searchTextOf(parts: readonly unknown[]): string {
  return textOfValue(
    parts.flatMap((part) => {
      return part && typeof part === 'object' ? Object.values(part) : [part]
    })
  )
    .toLowerCase()
    .slice(0, SEARCH_TEXT_MAX_LENGTH)
}

// What a row is made of besides its look: its name, its time, its work, and the
// events, commit or run behind it.
type RowSource = {
  readonly name: string
  readonly at: string
  readonly workHandle: string
  readonly events: readonly SiteEvent[]
  readonly commit?: SiteCommit
  readonly run?: AgentRun
}

function activityRow(look: ActivityLook, source: RowSource): ActivityRow {
  const { name, at, workHandle, events, commit, run } = source
  const workName = shortWorkOrTaskName(workHandle)
  return {
    name,
    kind: look.kind,
    tone: look.tone,
    mark: look.mark,
    pill: look.pill,
    ...(look.lead ? { lead: look.lead } : {}),
    isLeadMono: look.kind === 'commit' || /^(Q\d*|LAW-\d+)$/.test(look.lead ?? ''),
    text: look.text,
    ...(look.note ? { note: look.note } : {}),
    headline: look.headline,
    workHandle,
    workName,
    at,
    atMs: Date.parse(at),
    day: localDay(at),
    isDim: look.isDim ?? false,
    events,
    ...(commit ? { commit } : {}),
    ...(run ? { run } : {}),
    search: searchTextOf([look.lead, look.pill, workName, workHandle, events, commit, look.text, look.note]),
  }
}

function commitRow(commit: SiteCommit): ActivityRow {
  const subtask = typeof commit.subtask === 'number' ? `subtask ${commit.subtask}` : undefined
  const look: ActivityLook = {
    kind: 'commit',
    tone: 'idle',
    mark: '',
    pill: 'commit',
    lead: shortSha(commit.sha),
    text: commit.subject,
    ...(subtask ? { note: subtask } : {}),
    headline: commit.subject,
    isDim: commit.merge,
  }
  return activityRow(look, {
    name: commit.sha,
    at: commit.at,
    workHandle: commit.work ?? commit.task ?? '',
    events: [],
    commit,
  })
}

function eventsOfRun(run: RunEvents): SiteEvent[] {
  return [...(run.dispatched ? [run.dispatched] : []), ...(run.joined ? [run.joined] : []), ...run.reports].sort(
    (a, b) => {
      return a.id.localeCompare(b.id)
    }
  )
}

function runRow(run: RunEvents): ActivityRow {
  const { dispatched, joined, reports } = run
  const events = eventsOfRun(run)
  const first = events[0]
  const ended =
    reports.find((report) => {
      return report.by === 'hook'
    }) ?? reports[0]
  const summary =
    reports.findLast((report) => {
      return report.by === 'lead'
    }) ?? ended
  // A foreground agent's join comes after its report: it says nothing of when
  // the agent began
  const began = dispatched?.at ?? (joined && (!ended || joined.at <= ended.at) ? joined.at : undefined)
  const sentAt = began ?? first?.at ?? ''
  const what = joined?.what ?? dispatched?.what ?? ''
  const role = joined?.role ?? dispatched?.role ?? (what || 'agent')
  const owner = [joined, dispatched, ...reports].find((event) => {
    return (event?.work ?? event?.task) !== undefined
  })
  const workHandle = owner?.work ?? owner?.task ?? ''
  const did = firstLine(summary?.did) || what
  const when = runTimeText({ began, endedAt: ended?.at, sentAt })
  const text = `${when}${ended && did ? `: ${did}` : ''}`
  const look: ActivityLook = {
    kind: 'agent',
    tone: ended ? 'done' : 'run',
    mark: 'dot',
    pill: 'agent',
    lead: role,
    text,
    headline: `${role}${what && what !== role ? `: ${what}` : ''}`,
  }
  return activityRow(look, {
    name: first?.id ?? '',
    at: ended?.at ?? sentAt,
    workHandle,
    events,
    run: {
      role,
      ...(joined?.agent ? { agent: joined.agent } : {}),
      sentAt,
      ...(ended ? { reportedAt: ended.at } : {}),
    },
  })
}

// When a run ran: from when it began to its report, or when it reported, or
// when it was sent while it is open.
function runTimeText(times: {
  readonly began?: string
  readonly endedAt?: string
  readonly sentAt: string
}): string {
  const { began, endedAt, sentAt } = times
  if (!endedAt) {
    return `sent ${clockTime(sentAt)}`
  }
  if (!began) {
    return `reported ${clockTime(endedAt)}`
  }
  return `ran ${clockTime(began)} to ${clockTime(endedAt)} (${shortSpan(Date.parse(endedAt) - Date.parse(began))})`
}

function agentOfFacts(facts: SiteFacts, id: string): SiteAgent | undefined {
  const owned = [...facts.works, ...facts.tasks].flatMap((item) => {
    return item.agents
  })
  return [...owned, ...facts.lookups].find((agent) => {
    return agent.id === id
  })
}

/**
 * A row as it reads now: an open run is running, or ended without a report at its last sign (its activity's time, else
 * when it was sent). As it was made while the facts are not there yet.
 */
export function rowAsNow(
  row: ActivityRow,
  facts: SiteFacts | undefined,
  /** Milliseconds since the epoch. */
  now: number
): { readonly tone: Tone; readonly text: string } {
  const { run } = row
  if (!facts || !run || run.reportedAt) {
    return { tone: row.tone, text: row.text }
  }
  const agent = run.agent ? agentOfFacts(facts, run.agent) : undefined
  const sign = agent?.lastSignAt ?? (run.agent ? facts.live[run.agent]?.at : undefined) ?? run.sentAt
  return agentStateAt({ ...agent, lastSignAt: sign, reportedAt: undefined }, now) === 'ended'
    ? {
        tone: 'quiet',
        text: `sent ${clockTime(run.sentAt)}, ended without a report, its last sign ${clockTime(sign)}`,
      }
    : { tone: row.tone, text: `sent ${clockTime(run.sentAt)}, running` }
}

// The key a question is found by, small: q12; none for another event, or a
// question with no number.
function questionKey(event: SiteEvent): string | undefined {
  const isQuestion = event.type === 'awaiting-owner' || event.type === 'law-proposal'
  return isQuestion && event.q !== undefined ? `q${event.q}` : undefined
}

// The key of the question a rewording names, written as a question's own key
// is.
function rewordedTargetKey(event: SiteEventOf<'question-reworded'>): string {
  return event.of.trim().toLowerCase()
}

function foldedEventRow(
  event: SiteEvent,
  folded: { reworded: SiteEventOf<'question-reworded'>[]; settled?: SettledEvent },
  facts: SiteFacts
): ActivityRow {
  const base = event.type === 'awaiting-owner' ? questionLook(event, folded.reworded) : lookOfEvent(event, facts)
  const events = [event, ...folded.reworded, ...(folded.settled ? [folded.settled] : [])]
  const last = events.at(-1) ?? event
  return activityRow(withSettlement(base, folded.settled), {
    name: event.id,
    at: last.at,
    workHandle: event.work ?? event.task ?? '',
    events,
  })
}

/**
 * Every thing that happened, newest first, for the pane to group by the owner's local day; a stable order when two
 * share a time. The same facts give the same rows, and every event of the data is behind exactly one row.
 * The folding rule:
 * - An event that settles another is no line: it joins the row of the event it names (a question and its answer, a
 *   put-off thing and what became of it), and so does a `question-reworded` that names a question by its number.
 *   The row stands at the time of the last of its events: an answer brings the question to the day it was answered
 *   on.
 * - An agent's run is one line from sent to reported: its `agent-dispatched`, `agent-joined` and every
 *   `agent-reported` (the hook's and the lead's), tied together as one run. The run stands at its first report, or
 *   at its dispatch while it is open.
 * - A commit is a line of its own, from the commits of the works and tasks.
 * - Every other event is one line. A type the site does not know is shown by its type, with its first field.
 */
export function activityRows(facts: SiteFacts): ActivityRow[] {
  const { events } = facts
  const index = indexEvents(events)
  const runs = agentRunsOf(events)
  const inRuns = new Set(
    runs.flatMap((run) => {
      return eventsOfRun(run).map((event) => {
        return event.id
      })
    })
  )
  const eventRows = events.flatMap((event) => {
    const isFolded =
      inRuns.has(event.id) ||
      (event.type === 'settled' && index.byId.has(event.event)) ||
      (event.type === 'question-reworded' && index.askedAs.has(rewordedTargetKey(event)))
    if (isFolded) {
      return []
    }
    const folded = { reworded: index.rewordedOf.get(event.id) ?? [], settled: index.settledOf.get(event.id) }
    return [foldedEventRow(event, folded, facts)]
  })
  const commits = [...facts.works, ...facts.tasks].flatMap((item) => {
    return item.commits.map(commitRow)
  })
  return [...eventRows, ...runs.map(runRow), ...commits].sort((a, b) => {
    return b.atMs - a.atMs || b.name.localeCompare(a.name)
  })
}

// The events by id, each settling event by the one it settles, each question by
// its key, and the rewordings of each.
function indexEvents(events: readonly SiteEvent[]): {
  readonly byId: ReadonlyMap<string, SiteEvent>
  readonly settledOf: ReadonlyMap<string, SettledEvent>
  readonly askedAs: ReadonlyMap<string, SiteEvent>
  readonly rewordedOf: ReadonlyMap<string, SiteEventOf<'question-reworded'>[]>
} {
  const byId = new Map<string, SiteEvent>()
  const settledOf = new Map<string, SettledEvent>()
  const askedAs = new Map<string, SiteEvent>()
  for (const event of events) {
    byId.set(event.id, event)
    if (event.type === 'settled') {
      settledOf.set(event.event, event)
    }
    const key = questionKey(event)
    if (key) {
      askedAs.set(key, event)
    }
  }
  const rewordedOf = new Map<string, SiteEventOf<'question-reworded'>[]>()
  for (const event of events) {
    const target = event.type === 'question-reworded' ? askedAs.get(rewordedTargetKey(event)) : undefined
    if (event.type === 'question-reworded' && target) {
      getOrCreate(rewordedOf, target.id, () => {
        return []
      }).push(event)
    }
  }
  return { byId, settledOf, askedAs, rewordedOf }
}

/** What the pane shows of an event beyond who, when and where: its fields by their own names, in the table's order. */
export function eventFieldsShown(
  event: SiteEvent,
  facts: SiteFacts
): { readonly name: string; readonly value: string | readonly string[] }[] {
  const fields = fieldsOfEvent(event)
  const own = Object.keys(facts.eventFields[event.type] ?? {})
  const base = new Set(['id', 'at', 'type', 'by', 'work', 'task', 'agent', 'session'])
  const extra = Object.keys(fields).filter((name) => {
    return !base.has(name) && !own.includes(name)
  })
  return [...own, ...extra].flatMap((name): { name: string; value: string | readonly string[] }[] => {
    const value = fields[name]
    if (value === undefined) {
      return []
    }
    if (Array.isArray(value)) {
      return [{ name, value: value.map(String) }]
    }
    return [{ name, value: typeof value === 'object' ? JSON.stringify(value) : String(value) }]
  })
}
