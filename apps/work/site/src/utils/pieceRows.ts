/**
 * A piece's page as rows: its tasks, and its story: events, commits and agent runs in one list, newest first, with
 * what Claude is to do about the piece on top. Pure: the same facts and time give the same rows in the same order.
 *
 * An agent's dispatch, join and report are one row, its run. A commit that carries a task is one row of the story,
 * and the task's row names it. An event that only says what another row says (`commit-placed`, `settled`) is no row.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteCommit } from '../../../src/server/siteFacts'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import type { SiteTask } from '../../../src/server/siteFacts'
import type { Tone } from './pieceLook'
import { SHORT_SHA_LENGTH } from '../../../src/pieces/commits'
import { DESCRIPTION_MAX_LENGTH } from '../../../src/agents/agentHookEvents'
import { shortSpan } from './times'

export type PieceSection = 'tasks' | 'story'

/** The one thing of the site's data a row stands for. */
type PieceThing =
  | { readonly kind: 'task'; readonly task: SiteTask }
  | { readonly kind: 'commit'; readonly commit: SiteCommit }
  | { readonly kind: 'event'; readonly event: SiteEvent }
  | { readonly kind: 'run'; readonly agent?: SiteAgent; readonly dispatch?: SiteEvent }
  | { readonly kind: 'claude'; readonly text: string }

export type PieceRow = {
  /** What the address, the aria ids and `y` go by: `task-3`, a sha, an event's id, an agent's id, `for-claude-1`. */
  readonly name: string
  readonly section: PieceSection
  /** A task's number; nothing in the story. */
  readonly label: string
  readonly tone: Tone
  readonly mark: 'dot' | 'ring'
  readonly pill: string
  /** An agent's role, said in bold before the text. */
  readonly bold?: string
  /** A short name said in mono before the text: a commit's sha, a question's number. */
  readonly mono?: string
  readonly title: string
  /** Said small after the text. */
  readonly note?: string
  /** The fourth column: a task's commit, a commit's task, a question's state, an agent's files. */
  readonly meta: string
  /** When it came about; none for a task not begun and for what is for Claude. */
  readonly at?: string
  /** From when its age counts: an agent at work. */
  readonly since?: string
  /** An agent at work: its time says now. */
  readonly isNow: boolean
  /** Not begun, or for Claude: shown dim. */
  readonly isDim: boolean
  readonly thing: PieceThing
}

type StoryLook = {
  readonly pill: string
  readonly tone?: Tone
  readonly mark?: 'dot' | 'ring'
  readonly mono?: string
  readonly title: string
  readonly note?: string
  readonly meta?: string
  readonly isDim?: boolean
}

type SettledLookups = {
  readonly open: ReadonlySet<string>
  readonly settledHow: ReadonlyMap<string, string>
}

type SortableRow = {
  readonly row: PieceRow
  /** 0 an agent at work, 1 what is for Claude, 2 the rest, by time. */
  readonly pin: 0 | 1 | 2
  readonly ms: number
  /** Of what kind: what comes first when two things share a time. */
  readonly rank: number
  /** Within its kind: a later thing has the higher number. */
  readonly seq: number
}

/** A commit's hash as the page writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}

const SETTLED_WORDS: Readonly<Record<string, string>> = {
  'answered': 'answered',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'made a law',
  'refused': 'refused',
}

/** What an event of each type says in the story; none for one that another row says. */
const LOOK_OF_EVENT: {
  readonly [Type in SiteEvent['type']]: (event: SiteEventOf<Type>, at: SettledLookups) => StoryLook | undefined
} = {
  'session-started': () => {
    return undefined
  },
  'work-opened': (event) => {
    return { pill: 'opened', title: event.title }
  },
  'agent-dispatched': () => {
    return undefined
  },
  'agent-joined': () => {
    return undefined
  },
  'agent-reported': () => {
    return undefined
  },
  'work-closed': (event) => {
    return { pill: 'closed', tone: 'done', title: event.outcome === 'done' ? 'done' : 'given up' }
  },
  'awaiting-owner': (event, { open, settledHow }) => {
    const isOpen = open.has(event.id)
    return {
      pill: 'question',
      tone: isOpen ? 'attn' : 'idle',
      mark: isOpen ? 'dot' : 'ring',
      ...(event.q === undefined ? {} : { mono: `Q${event.q}` }),
      title: event.question,
      meta: isOpen ? 'open' : (settledHow.get(event.id) ?? 'closed'),
    }
  },
  'question-reworded': (event) => {
    return { pill: 'reworded', title: `${event.of} said anew${event.question ? `: ${event.question}` : ''}` }
  },
  'deferred': (event) => {
    return { pill: 'put off', title: `${event.what}, until ${event.until}` }
  },
  'law-proposal': (event) => {
    return {
      pill: 'law',
      title: `${event.change}${event.law ? ` of LAW-${event.law}` : ''}: ${event.text}`,
    }
  },
  'law-doubted': (event) => {
    return { pill: 'in doubt', tone: 'doubt', title: `LAW-${event.law}: ${event.missing}` }
  },
  'law-broken': (event) => {
    return { pill: 'broken', tone: 'err', title: `LAW-${event.law}: ${event.what}` }
  },
  'blocked': (event, { open }) => {
    return { pill: 'blocked', title: event.on, isDim: open.has(event.id) }
  },
  'found': (event, { open }) => {
    return { pill: 'found', title: `${event.where}: ${event.what}`, isDim: open.has(event.id) }
  },
  'settled': () => {
    return undefined
  },
  'decision': (event) => {
    return { pill: 'decision', title: event.what, note: event.who === 'owner' ? 'yours' : "Claude's" }
  },
  'order-set': (event) => {
    return { pill: 'order', title: event.list.join('; ') }
  },
  'note': (event) => {
    return { pill: 'note', title: event.text }
  },
  'task-done': (event) => {
    return {
      pill: 'task done',
      tone: 'done',
      mark: 'dot',
      title: `task ${event.task}: ${event.why}`,
      meta: `task ${event.task}`,
    }
  },
  'commit-placed': () => {
    return undefined
  },
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function taskPill(task: SiteTask): Pick<PieceRow, 'pill' | 'tone' | 'mark'> {
  if (task.state === 'done') {
    return { pill: 'done', tone: 'done', mark: 'dot' }
  }
  const [first, ...others] = task.waitsOn
  if (first !== undefined) {
    return { pill: `waits on Q${first}${others.length ? ` +${others.length}` : ''}`, tone: 'attn', mark: 'dot' }
  }
  return task.state === 'now'
    ? { pill: 'now', tone: 'run', mark: 'dot' }
    : { pill: 'to do', tone: 'idle', mark: 'ring' }
}

function taskRow(task: SiteTask, piece: SitePiece): PieceRow {
  const commit = piece.commits.find((one) => {
    return one.sha === task.commits[0]
  })
  const more = task.commits.length - 1
  const at = commit?.at ?? task.markedDone?.at
  const meta = commit
    ? `${shortSha(commit.sha)}${more > 0 ? ` +${more}` : ''}`
    : task.markedDone
      ? 'no commit'
      : ''
  return {
    name: `task-${task.n}`,
    section: 'tasks',
    label: String(task.n),
    ...taskPill(task),
    title: task.title,
    meta,
    ...(at ? { at } : {}),
    isNow: false,
    isDim: task.state === 'todo' && task.waitsOn.length === 0,
    thing: { kind: 'task', task },
  }
}

/** The tasks of the piece's plan, one row each, in the plan's order; none with no plan. */
export function taskRows(piece: SitePiece): PieceRow[] {
  return piece.tasks.map((task) => {
    return taskRow(task, piece)
  })
}

/** What the piece's empty list of tasks says: that it has no plan yet, or a plan with no task line yet; and where its design is. */
export function noTasksWords(piece: Pick<SitePiece, 'design' | 'plan'>): string {
  const why = piece.plan
    ? 'The plan has no "### Task N:" line yet: its tasks come from those lines.'
    : 'No plan yet: its tasks come from the plan, a "### Task N:" line each.'
  return piece.design ? `${why} Its design is under Design (d).` : why
}

type StoryDraft = Pick<PieceRow, 'name' | 'tone' | 'mark' | 'pill' | 'title' | 'thing'> & Partial<PieceRow>

function storyRow(row: StoryDraft): PieceRow {
  return { section: 'story', label: '', meta: '', isNow: false, isDim: false, ...row }
}

function eventRow(event: SiteEvent, at: SettledLookups): PieceRow | undefined {
  const look = (LOOK_OF_EVENT[event.type] as (event: SiteEvent, at: SettledLookups) => StoryLook | undefined)(
    event,
    at
  )
  return look
    ? storyRow({
        name: event.id,
        tone: look.tone ?? 'idle',
        mark: look.mark ?? 'ring',
        pill: look.pill,
        ...(look.mono ? { mono: look.mono } : {}),
        title: oneLine(look.title),
        ...(look.note ? { note: look.note } : {}),
        ...(look.meta ? { meta: look.meta } : {}),
        at: event.at,
        isDim: look.isDim ?? false,
        thing: { kind: 'event', event },
      })
    : undefined
}

function commitRow(commit: SiteCommit, piece: SitePiece): PieceRow {
  const hasPlan = piece.tasks.length > 0
  const isUnplaced = commit.task === undefined && !commit.merge
  return storyRow({
    name: commit.sha,
    tone: 'idle',
    mark: 'ring',
    pill: commit.merge ? 'merge' : 'commit',
    mono: shortSha(commit.sha),
    title: oneLine(commit.subject),
    meta: typeof commit.task === 'number' ? `task ${commit.task}` : hasPlan && !commit.merge ? 'no task' : '',
    at: commit.at,
    isDim: hasPlan && isUnplaced,
    thing: { kind: 'commit', commit },
  })
}

function runTitle(agent: SiteAgent, facts: SiteFacts, isQuiet: boolean): string {
  const live = facts.live[agent.id]
  const doing = live?.doing?.what
  const last = live?.did ? `Last: ${live.did.what}` : undefined
  return (isQuiet ? (last ?? doing) : (doing ?? last)) ?? agent.what ?? 'no sign of life yet'
}

function runRow(agent: SiteAgent, facts: SiteFacts, now: number): SortableRow {
  const live = facts.live[agent.id]
  const sign = Date.parse(live?.at ?? agent.joinedAt)
  const isQuiet = !agent.reported && now - sign > facts.quietMs
  const files = live?.files.length ?? 0
  const row = storyRow({
    name: agent.id,
    tone: agent.reported ? 'done' : isQuiet ? 'quiet' : 'run',
    mark: 'dot',
    pill: agent.reported ? 'reported' : isQuiet ? `quiet ${shortSpan(now - sign)}` : 'at work',
    bold: agent.role,
    title: oneLine(agent.reported ? (agent.did ?? 'reported') : runTitle(agent, facts, isQuiet)),
    meta: !agent.reported && files > 0 ? `${files} files` : '',
    at: agent.reportedAt ?? new Date(sign).toISOString(),
    ...(agent.reported ? {} : { since: agent.joinedAt }),
    isNow: !agent.reported && !isQuiet,
    thing: { kind: 'run', agent },
  })
  return { row, pin: agent.reported ? 2 : 0, ms: Date.parse(agent.reportedAt ?? agent.joinedAt), rank: 0, seq: 0 }
}

function isDispatchFor(dispatch: SiteEventOf<'agent-dispatched'>, agent: SiteAgent): boolean {
  return agent.what
    ? dispatch.what.trim().slice(0, DESCRIPTION_MAX_LENGTH) === agent.what
    : (dispatch.role ?? 'agent') === agent.role
}

/** The runs of the piece's agents; a dispatch no agent has joined yet is a run of its own, `sent`. */
function runRows(piece: SitePiece, facts: SiteFacts, now: number): SortableRow[] {
  const dispatches = facts.events.filter((event): event is SiteEventOf<'agent-dispatched'> => {
    return event.type === 'agent-dispatched' && event.work === piece.handle
  })
  const taken = new Set<string>()
  const joined = piece.agents.map((agent) => {
    const dispatch = dispatches.findLast((one) => {
      return !taken.has(one.id) && one.at <= agent.joinedAt && isDispatchFor(one, agent)
    })
    if (dispatch) {
      taken.add(dispatch.id)
    }
    return runRow(agent, facts, now)
  })
  const sent = dispatches
    .filter((one) => {
      return !taken.has(one.id)
    })
    .map((one): SortableRow => {
      const row = storyRow({
        name: one.id,
        tone: 'idle',
        mark: 'ring',
        pill: 'sent',
        bold: one.role ?? 'agent',
        title: oneLine(one.what),
        at: one.at,
        thing: { kind: 'run', dispatch: one },
      })
      return { row, pin: 2, ms: Date.parse(one.at), rank: 0, seq: 0 }
    })
  return [...joined, ...sent]
}

function settledLookupsOf(facts: SiteFacts): SettledLookups {
  const settledHow = new Map<string, string>()
  for (const event of facts.events) {
    if (event.type === 'settled') {
      settledHow.set(event.event, SETTLED_WORDS[event.how] ?? event.how)
    }
  }
  const open = new Set(
    [
      ...facts.open.questions.map(({ asked }) => {
        return asked
      }),
      ...facts.open.blocked,
      ...facts.open.found,
    ].map((event) => {
      return event.id
    })
  )
  return { open, settledHow }
}

function byStoryOrder(a: SortableRow, b: SortableRow): number {
  if (a.pin !== b.pin) {
    return a.pin - b.pin
  }
  const order = a.pin === 1 ? a.seq - b.seq : b.ms - a.ms || a.rank - b.rank || b.seq - a.seq
  return order || a.row.name.localeCompare(b.row.name)
}

/**
 * The story, newest first: agents at work, then what is for Claude, then everything else by its time.
 *
 * @param now - Milliseconds since the epoch.
 */
export function storyRows(piece: SitePiece, facts: SiteFacts, now: number): PieceRow[] {
  const lookups = settledLookupsOf(facts)
  const events = facts.events.flatMap((event, index): SortableRow[] => {
    const row = event.work === piece.handle ? eventRow(event, lookups) : undefined
    return row ? [{ row, pin: 2, ms: Date.parse(event.at), rank: 2, seq: index }] : []
  })
  const commits = piece.commits.map((commit, index): SortableRow => {
    return {
      row: commitRow(commit, piece),
      pin: 2,
      ms: Date.parse(commit.at),
      rank: 1,
      seq: piece.commits.length - index,
    }
  })
  const claude = piece.forClaude.map((text, index): SortableRow => {
    const row = storyRow({
      name: `for-claude-${index + 1}`,
      tone: 'idle',
      mark: 'ring',
      pill: 'for Claude',
      title: oneLine(text),
      isDim: true,
      thing: { kind: 'claude', text },
    })
    return { row, pin: 1, ms: 0, rank: 0, seq: index }
  })
  return [...events, ...commits, ...claude, ...runRows(piece, facts, now)].sort(byStoryOrder).map(({ row }) => {
    return row
  })
}
