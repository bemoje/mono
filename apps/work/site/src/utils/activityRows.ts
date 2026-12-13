/**
 * Activity as rows: one line for each thing that happened, newest first, grouped by the owner's local day. Pure: the
 * same facts give the same rows, and every event of the data is behind exactly one row (the pane lists them).
 *
 * The folding rule:
 * - A `settled` event is no line: it joins the row of the event it names (a question and its answer, a put-off
 *   thing and what became of it), and so does a `question-reworded` that names a question by its number. The row
 *   stands at the time of the last of its events: an answer brings the question to the day it was answered on.
 * - An agent's run is one line from sent to reported: its `agent-dispatched`, `agent-joined` and every
 *   `agent-reported` (the hook's and the lead's). They are tied by the agent's ID; a dispatch, which has none, goes to
 *   the join that follows it with the same description and piece, and a report with no join to the oldest dispatch
 *   before it of its kind of agent. The run stands at its first report, or at its dispatch while it is open.
 * - A commit is a line of its own, from the pieces' commits.
 * - Every other event is one line. A type this file does not know is shown by its type, with its first field.
 */
import type { SiteCommit } from '../../../src/server/siteFacts'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { clock } from './ages'
import { dayKey } from './ages'
import { shortOf } from './inboxRows'
import { spanShort } from './ages'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SHORT_SHA = 7

export type ActivityKind = 'question' | 'decision' | 'agent' | 'commit' | 'law' | 'note' | 'other'
type Tone = 'attn' | 'run' | 'quiet' | 'done' | 'doubt' | 'err' | 'idle'

/** An agent's run: sent, joined, reported. */
type Run = {
  readonly role: string
  /** The agent's ID; none for one that never joined. */
  readonly agent?: string
  readonly sentAt: string
  readonly reportedAt?: string
}

export type ActivityRow = {
  /** What the address and the aria ids go by, and `y` copies: the id of its first event, or a commit's hash. */
  readonly name: string
  readonly kind: ActivityKind
  readonly tone: Tone
  readonly mark: 'dot' | 'ring' | ''
  readonly pill: string
  /** Bold, or a hash in mono, before the text: `Q21`, `LAW-5`, `builder`, `a3f9c21`. */
  readonly lead?: string
  readonly isLeadMono: boolean
  readonly text: string
  /** A quieter line after the text. */
  readonly note?: string
  /** The thing in one line, whole: what the pane leads with. */
  readonly headline: string
  /** The handle of its piece, or none. */
  readonly work: string
  /** The short name of its piece, `w-12`, or none. */
  readonly piece: string
  readonly at: string
  readonly ms: number
  /** Its local day, `2026-12-13`: what it is grouped under. */
  readonly day: string
  readonly isDim: boolean
  /** The events behind the line, oldest first; none for a commit. */
  readonly events: readonly SiteEvent[]
  readonly commit?: SiteCommit
  readonly run?: Run
  /** Every word of it, small, for finding. */
  readonly search: string
}

type Look = Pick<ActivityRow, 'kind' | 'tone' | 'mark' | 'pill' | 'text' | 'headline'> & {
  readonly lead?: string
  readonly note?: string
  readonly isDim?: boolean
}

type Settled = SiteEventOf<'settled'>

const SETTLED_PILL: Readonly<Record<string, string>> = {
  'answered': 'answer',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'law made',
  'refused': 'refused',
}
const SETTLED_NOTE: Readonly<Record<string, string>> = {
  'answered': 'answered',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'made into a law',
  'refused': 'refused',
}
const NOT_GOOD = new Set(['dropped', 'refused'])
const SEARCH_LENGTH = 6000

/** A heading's words for a local day: `Today` with `Monday 14`, `Yesterday`, or the day in full. */
export function dayHeading(now: number, key: string): { readonly title: string; readonly sub: string } {
  const [year = 0, month = 1, date = 1] = key.split('-').map(Number)
  const day = new Date(year, month - 1, date)
  const name = `${DAYS[day.getDay()]} ${date}`
  const today = new Date(now)
  const isDay = (other: Date): boolean => {
    return dayKey(other.toISOString()) === key
  }
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12)
  if (isDay(new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12))) {
    return { title: 'Today', sub: name }
  }
  return isDay(yesterday)
    ? { title: 'Yesterday', sub: name }
    : { title: `${name} ${MONTHS[day.getMonth()]}`, sub: '' }
}

/** A time as the pane words it: `10:40 today`, `17:12 yesterday`, `09:15, 12 December`. */
export function whenWords(now: number, iso: string): string {
  const { title } = dayHeading(now, dayKey(iso))
  const day = new Date(iso)
  return title === 'Today' || title === 'Yesterday'
    ? `${clock(iso)} ${title.toLowerCase()}`
    : `${clock(iso)}, ${day.getDate()} ${MONTHS[day.getMonth()]}`
}

function textOf(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  return Array.isArray(value) ? value.map(textOf).join(' ') : typeof value === 'number' ? String(value) : ''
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

function settleLook(base: Look, settled: Settled | undefined): Look {
  if (!settled) {
    return base
  }
  const isGood = !NOT_GOOD.has(settled.how)
  const said = `${SETTLED_NOTE[settled.how] ?? settled.how}${settled.answer ? `: ${settled.answer}` : ''}`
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
): Look {
  const question =
    reworded.findLast((one) => {
      return one.question !== undefined
    })?.question ?? asked.question
  return {
    kind: 'question',
    tone: 'attn',
    mark: 'dot',
    pill: 'question',
    lead: asked.q === undefined ? 'Q' : `Q${asked.q}`,
    text: question,
    headline: question,
  }
}

function proposalLook(event: SiteEventOf<'law-proposal'>): Look {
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
    lead: event.q === undefined ? 'Q' : `Q${event.q}`,
    text: `${verb[event.change]}: ${event.text}`,
    headline: event.text,
  }
}

function lawLook(event: SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'>): Look {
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

function other(pill: string, text: string, tone: Tone = 'idle'): Look {
  return { kind: 'other', tone, mark: '', pill, text, headline: text }
}

function pieceTitle(handle: string | undefined, facts: SiteFacts): string {
  return (
    facts.pieces.find((piece) => {
      return piece.handle === handle
    })?.title ??
    handle ??
    ''
  )
}

/** The first field of a type the table names, for a type this file does not know. */
function firstFieldOf(event: SiteEvent, facts: SiteFacts): string {
  const names = Object.keys(facts.eventFields[event.type] ?? {})
  const record = event as unknown as Record<string, unknown>
  const name = names.find((one) => {
    return textOf(record[one])
  })
  return name ? textOf(record[name]) : event.type
}

function describe(event: SiteEvent, facts: SiteFacts): Look {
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
    case 'law-proposal': {
      return proposalLook(event)
    }
    case 'law-doubted':
    case 'law-broken': {
      return lawLook(event)
    }
    case 'work-opened': {
      return other('opened', event.title)
    }
    case 'work-closed': {
      const text = `${pieceTitle(event.work, facts)}, ${event.outcome === 'done' ? 'done' : 'given up'}`
      return other('closed', text, 'done')
    }
    case 'order-set': {
      return other('order', `Up next: ${event.list.join(', ')}`)
    }
    case 'task-done': {
      return other('task', `Task ${event.task} done: ${event.why}`, 'done')
    }
    case 'commit-placed': {
      const task = event.task === undefined ? 'no task' : `task ${event.task}`
      return other('placed', `${event.commit.slice(0, SHORT_SHA)} placed on ${task}`)
    }
    case 'session-started': {
      return { ...other('session', `A session began: ${event.how}`), kind: 'agent', isDim: true }
    }
    case 'agent-dispatched': {
      return {
        ...other('agent', `sent: ${event.what}`),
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
      return { ...other('agent', text), kind: 'agent', lead: event.type === 'agent-joined' ? event.role : 'agent' }
    }
    case 'question-reworded': {
      return other('reworded', `${event.of}: ${event.question ?? 'said anew'}`)
    }
    case 'settled': {
      return other('settled', `${SETTLED_NOTE[event.how] ?? event.how}${event.answer ? `: ${event.answer}` : ''}`)
    }
    case 'awaiting-owner': {
      return questionLook(event, [])
    }
    default: {
      const unknown = event as SiteEvent
      return other(unknown.type, firstFieldOf(unknown, facts))
    }
  }
}

function searchOf(parts: readonly unknown[]): string {
  return textOf(
    parts.flatMap((part) => {
      return part && typeof part === 'object' ? Object.values(part) : [part]
    })
  )
    .toLowerCase()
    .slice(0, SEARCH_LENGTH)
}

function rowOf(
  look: Look,
  base: { name: string; at: string; work: string; events: readonly SiteEvent[]; commit?: SiteCommit; run?: Run }
): ActivityRow {
  const { name, at, work, events, commit, run } = base
  const piece = shortOf(work)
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
    work,
    piece,
    at,
    ms: Date.parse(at),
    day: dayKey(at),
    isDim: look.isDim ?? false,
    events,
    ...(commit ? { commit } : {}),
    ...(run ? { run } : {}),
    search: searchOf([look.lead, look.pill, piece, work, events, commit, look.text, look.note]),
  }
}

function commitRow(commit: SiteCommit): ActivityRow {
  const task = typeof commit.task === 'number' ? `task ${commit.task}` : undefined
  const look: Look = {
    kind: 'commit',
    tone: 'idle',
    mark: '',
    pill: 'commit',
    lead: commit.sha.slice(0, SHORT_SHA),
    text: commit.subject,
    ...(task ? { note: task } : {}),
    headline: commit.subject,
    isDim: commit.merge,
  }
  return rowOf(look, { name: commit.sha, at: commit.at, work: commit.work ?? '', events: [], commit })
}

/** The events of an agent's run, tied together (see the folding rule at the top). */
type RunEvents = {
  readonly dispatched?: SiteEventOf<'agent-dispatched'>
  readonly joined?: SiteEventOf<'agent-joined'>
  readonly reports: readonly SiteEventOf<'agent-reported'>[]
}

function sameWork(a: string | undefined, b: string | undefined): boolean {
  return (a ?? '') === (b ?? '')
}

function joinedOf(events: readonly SiteEvent[]): SiteEventOf<'agent-joined'>[] {
  return events.filter((event): event is SiteEventOf<'agent-joined'> => {
    return event.type === 'agent-joined' && Boolean(event.agent)
  })
}

/** The run of every agent, and of every dispatch that no agent was found for. Oldest dispatch first. */
function runsOf(events: readonly SiteEvent[]): RunEvents[] {
  const dispatches = events.filter((event): event is SiteEventOf<'agent-dispatched'> => {
    return event.type === 'agent-dispatched'
  })
  const reports = events.filter((event): event is SiteEventOf<'agent-reported'> => {
    return event.type === 'agent-reported'
  })
  const taken = new Set<string>()
  const answers = (join: SiteEventOf<'agent-joined'>) => {
    return (dispatch: SiteEventOf<'agent-dispatched'>) => {
      const said = join.work ? join.what : join.role
      return (
        !taken.has(dispatch.id) &&
        dispatch.at <= join.at &&
        sameWork(dispatch.work, join.work) &&
        (!said || dispatch.what === said)
      )
    }
  }
  const joined = joinedOf(events).map((join) => {
    const dispatched = dispatches.findLast(answers(join))
    if (dispatched) {
      taken.add(dispatched.id)
    }
    return { join, dispatched }
  })
  const known = new Set(
    joined.map(({ join }) => {
      return join.agent
    })
  )
  const ofJoined: RunEvents[] = joined.map(({ join, dispatched }) => {
    return {
      ...(dispatched ? { dispatched } : {}),
      joined: join,
      reports: reports.filter((report) => {
        return report.agent === join.agent
      }),
    }
  })
  const alone = new Map<string, SiteEventOf<'agent-reported'>[]>()
  for (const report of reports) {
    if (report.agent && known.has(report.agent)) {
      continue
    }
    const key = report.agent ?? report.id
    alone.set(key, [...(alone.get(key) ?? []), report])
  }
  const ofReports: RunEvents[] = [...alone.values()].map((group) => {
    const kind = group.find((report) => {
      return report.kind
    })?.kind
    const dispatched = dispatches.find((dispatch) => {
      return (
        kind !== undefined &&
        !taken.has(dispatch.id) &&
        dispatch.at <= (group[0]?.at ?? '') &&
        dispatch.kind === kind
      )
    })
    if (dispatched) {
      taken.add(dispatched.id)
    }
    return { ...(dispatched ? { dispatched } : {}), reports: group }
  })
  const unanswered: RunEvents[] = dispatches
    .filter((dispatch) => {
      return !taken.has(dispatch.id)
    })
    .map((dispatched) => {
      return { dispatched, reports: [] }
    })
  return [...ofJoined, ...ofReports, ...unanswered]
}

function eventsOf(run: RunEvents): SiteEvent[] {
  return [...(run.dispatched ? [run.dispatched] : []), ...(run.joined ? [run.joined] : []), ...run.reports].sort(
    (a, b) => {
      return a.id.localeCompare(b.id)
    }
  )
}

function runRow(run: RunEvents): ActivityRow {
  const { dispatched, joined, reports } = run
  const events = eventsOf(run)
  const first = events[0]
  const ended =
    reports.find((report) => {
      return report.by === 'hook'
    }) ?? reports[0]
  const summary =
    reports.findLast((report) => {
      return report.by === 'lead'
    }) ?? ended
  // A foreground agent's join comes after its report: it says nothing of when the agent began
  const began = dispatched?.at ?? (joined && (!ended || joined.at <= ended.at) ? joined.at : undefined)
  const sentAt = began ?? first?.at ?? ''
  const what = joined?.what ?? dispatched?.what ?? ''
  const role = joined?.role ?? dispatched?.role ?? (what || 'agent')
  const work =
    joined?.work ??
    dispatched?.work ??
    reports.find((report) => {
      return report.work
    })?.work ??
    ''
  const did = firstLine(summary?.did) || what
  const span = ended && began ? ` (${spanShort(Date.parse(ended.at) - Date.parse(began))})` : ''
  const when = ended
    ? began
      ? `ran ${clock(began)} to ${clock(ended.at)}${span}`
      : `reported ${clock(ended.at)}`
    : `sent ${clock(sentAt)}`
  const text = `${when}${ended && did ? `: ${did}` : ''}`
  const look: Look = {
    kind: 'agent',
    tone: ended ? 'done' : 'run',
    mark: 'dot',
    pill: 'agent',
    lead: role,
    text,
    headline: `${role}${what && what !== role ? `: ${what}` : ''}`,
  }
  return rowOf(look, {
    name: first?.id ?? '',
    at: ended?.at ?? sentAt,
    work,
    events,
    run: {
      role,
      ...(joined?.agent ? { agent: joined.agent } : {}),
      sentAt,
      ...(ended ? { reportedAt: ended.at } : {}),
    },
  })
}

/** A row as it reads now: an open run is at work, or quiet since its last sign (the live entry's, else its join). */
export function shownAs(
  row: ActivityRow,
  facts: SiteFacts,
  now: number
): { readonly tone: Tone; readonly text: string } {
  const { run } = row
  if (!run || run.reportedAt) {
    return { tone: row.tone, text: row.text }
  }
  const sign = (run.agent ? facts.live[run.agent]?.at : undefined) ?? run.sentAt
  const isQuiet = now - Date.parse(sign) > facts.quietMs
  return isQuiet
    ? { tone: 'quiet', text: `sent ${clock(run.sentAt)}, quiet since ${clock(sign)}` }
    : { tone: row.tone, text: `sent ${clock(run.sentAt)}, at work` }
}

function questionNumber(event: SiteEvent): string {
  return event.type === 'awaiting-owner' || event.type === 'law-proposal' ? `q${event.q ?? ''}` : ''
}

function thingRow(
  event: SiteEvent,
  folded: { reworded: SiteEventOf<'question-reworded'>[]; settled?: Settled },
  facts: SiteFacts
): ActivityRow {
  const base = event.type === 'awaiting-owner' ? questionLook(event, folded.reworded) : describe(event, facts)
  const events = [event, ...folded.reworded, ...(folded.settled ? [folded.settled] : [])]
  const last = events.at(-1) ?? event
  return rowOf(settleLook(base, folded.settled), { name: event.id, at: last.at, work: event.work ?? '', events })
}

/** Every thing that happened, newest first; a stable order when two share a time. */
export function activityRows(facts: SiteFacts): ActivityRow[] {
  const { events } = facts
  const settledOf = new Map<string, Settled>()
  const byId = new Map<string, SiteEvent>()
  const askedAs = new Map<string, SiteEvent>()
  for (const event of events) {
    byId.set(event.id, event)
    if (event.type === 'settled') {
      settledOf.set(event.event, event)
    }
    if (questionNumber(event).length > 1) {
      askedAs.set(questionNumber(event), event)
    }
  }
  const rewordedOf = new Map<string, SiteEventOf<'question-reworded'>[]>()
  for (const event of events) {
    const target = event.type === 'question-reworded' ? askedAs.get(event.of.trim().toLowerCase()) : undefined
    if (event.type === 'question-reworded' && target) {
      rewordedOf.set(target.id, [...(rewordedOf.get(target.id) ?? []), event])
    }
  }
  const runs = runsOf(events)
  const inRuns = new Set(
    runs.flatMap((run) => {
      return eventsOf(run).map((event) => {
        return event.id
      })
    })
  )
  const things = events.flatMap((event) => {
    const isFolded =
      inRuns.has(event.id) ||
      (event.type === 'settled' && byId.has(event.event)) ||
      (event.type === 'question-reworded' && askedAs.has(event.of.trim().toLowerCase()))
    if (isFolded) {
      return []
    }
    return [thingRow(event, { reworded: rewordedOf.get(event.id) ?? [], settled: settledOf.get(event.id) }, facts)]
  })
  const commits = facts.pieces.flatMap((piece) => {
    return piece.commits.map(commitRow)
  })
  return [...things, ...runs.map(runRow), ...commits].sort((a, b) => {
    return b.ms - a.ms || b.name.localeCompare(a.name)
  })
}

/** What the pane shows of an event beyond who, when and where: its fields by their own names, in the table's order. */
export function fieldsOf(
  event: SiteEvent,
  facts: SiteFacts
): { readonly name: string; readonly value: string | readonly string[] }[] {
  const record = event as unknown as Record<string, unknown>
  const own = Object.keys(facts.eventFields[event.type] ?? {})
  const base = new Set(['id', 'at', 'type', 'by', 'work', 'agent', 'session'])
  const extra = Object.keys(record).filter((name) => {
    return !base.has(name) && !own.includes(name)
  })
  return [...own, ...extra].flatMap((name): { name: string; value: string | readonly string[] }[] => {
    const value = record[name]
    if (value === undefined) {
      return []
    }
    if (Array.isArray(value)) {
      return [{ name, value: value.map(String) }]
    }
    return [{ name, value: typeof value === 'object' ? JSON.stringify(value) : String(value) }]
  })
}
