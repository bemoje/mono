/**
 * A piece's page as rows: its tasks; its story: events, commits and agent runs in one list, newest first, with
 * what Claude is to do about the piece on top; and its papers. Pure: the same facts and time give the same rows in the same order.
 *
 * An agent's dispatch, join and report are one row, its run. A commit that carries a task is one row of the story,
 * and the task's row names it. An event that only says what another row says (`commit-placed`, `settled`) is no row.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteCommit } from '../../../src/server/siteFacts'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePaper } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import type { SiteTask } from '../../../src/server/siteFacts'
import type { Mark } from './look'
import type { Tone } from './look'
import { countOf } from './countOf'
import { questionName } from './questionNames'
import { settledHowWords } from './settlements'
import { shortSha } from './pieceNames'
import { taskModelWords } from './pieceLook'
import { agentRunsOf } from './agentRuns'
import { agentTitle } from './agentSign'
import { isAgentQuiet } from './agentSign'
import { lastSignOf } from './agentSign'
import { shortSpan } from './times'

export type PieceSection = 'tasks' | 'story' | 'papers'

/** The one thing of the site's data a row stands for. */
type PieceThing =
  | { readonly kind: 'task'; readonly task: SiteTask }
  | { readonly kind: 'commit'; readonly commit: SiteCommit }
  | { readonly kind: 'event'; readonly event: SiteEvent }
  | { readonly kind: 'run'; readonly agent?: SiteAgent; readonly dispatch?: SiteEvent }
  | { readonly kind: 'claude'; readonly text: string }
  | { readonly kind: 'paper'; readonly paper: SitePaper }

export type PieceRow = {
  /** What the address, the aria ids and `y` go by: `task-3`, a sha, an event's id, an agent's id, `for-claude-1`, a paper's path. */
  readonly name: string
  readonly section: PieceSection
  /** A task's number; nothing in the story. */
  readonly label: string
  readonly tone: Tone
  readonly mark: Mark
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
  readonly mark?: Mark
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

/** Where a row of the story is pinned: an agent at work on top, then what is for Claude, then the rest by time. */
const PIN = { atWork: 0, forClaude: 1, rest: 2 } as const
/** What comes first of two things that share a time. */
const RANK = { run: 0, commit: 1, event: 2 } as const

type SortableRow = {
  readonly row: PieceRow
  readonly pin: (typeof PIN)[keyof typeof PIN]
  /** When it came about, in milliseconds since the epoch. */
  readonly atMs: number
  readonly rank: (typeof RANK)[keyof typeof RANK]
  /** Within its kind: a later thing has the higher number. */
  readonly seq: number
}

/** What an event of each type says in the story; none for one that another row says. */
const LOOK_OF_EVENT: {
  readonly [Type in SiteEvent['type']]: (
    event: SiteEventOf<Type>,
    lookups: SettledLookups
  ) => StoryLook | undefined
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
      ...monoOfQuestion(event),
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
  'law-proposal': (event, { open, settledHow }) => {
    return {
      pill: 'law',
      ...monoOfQuestion(event),
      title: `${event.change}${event.law ? ` of LAW-${event.law}` : ''}: ${event.text}`,
      meta: open.has(event.id) ? 'open' : (settledHow.get(event.id) ?? 'closed'),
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
    const done = event.task === undefined ? (event.step ?? '') : `task ${event.task}`
    return {
      pill: 'task done',
      tone: 'done',
      mark: 'dot',
      title: `${done}: ${event.why}`,
      meta: done,
    }
  },
  'commit-placed': () => {
    return undefined
  },
  // Of no piece: a gate passes on the whole tree
  'gate-passed': () => {
    return undefined
  },
}

function monoOfQuestion(event: SiteEvent): Pick<StoryLook, 'mono'> {
  const mono = questionName(event)
  return mono === undefined ? {} : { mono }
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
  const commitMeta = commit ? `${shortSha(commit.sha)}${more > 0 ? ` +${more}` : ''}` : undefined
  const meta = commitMeta ?? (task.markedDone ? 'no commit' : '')
  return {
    name: `task-${task.n}`,
    section: 'tasks',
    label: String(task.n),
    ...taskPill(task),
    title: task.title,
    ...(task.model ? { note: taskModelWords(task) } : {}),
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

/** The papers of the piece the rule lets be named, one row each, in the order the data lists them. */
export function paperRows(piece: SitePiece): PieceRow[] {
  return piece.papers.map((paper) => {
    return {
      name: paper.path,
      section: 'papers',
      label: '',
      tone: paper.unreadable ? 'attn' : 'idle',
      mark: 'ring',
      pill: paperKindOf(paper, piece),
      title: paper.name,
      ...(paper.unreadable ? { note: paper.unreadable } : {}),
      meta: paper.bytes === undefined ? '' : paperSizeWords(paper.bytes),
      isNow: false,
      isDim: false,
      thing: { kind: 'paper', paper },
    }
  })
}

function paperKindOf(paper: SitePaper, piece: SitePiece): string {
  if (paper.path === piece.design) {
    return 'design'
  }
  return paper.path === piece.plan ? 'plan' : 'paper'
}

const KILOBYTE = 1024

/** A paper's size in words: `226 bytes`, `300 KB`. */
export function paperSizeWords(bytes: number): string {
  return bytes < KILOBYTE ? `${bytes} bytes` : `${Math.round(bytes / KILOBYTE)} KB`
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

function eventRow(event: SiteEvent, lookups: SettledLookups): PieceRow | undefined {
  // The cast holds because the table's function for a type takes the event of that type, which event is
  const lookOf = LOOK_OF_EVENT[event.type] as (event: SiteEvent, lookups: SettledLookups) => StoryLook | undefined
  const look = lookOf(event, lookups)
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

/** An agent of the piece, and the dispatch that sent it when one is known. */
type AgentOfRun = { readonly agent: SiteAgent; readonly dispatch: SiteEvent | undefined }

function runRow(run: AgentOfRun, facts: SiteFacts, now: number): SortableRow {
  const { agent, dispatch } = run
  const sign = Date.parse(lastSignOf(agent, facts))
  const isQuiet = !agent.reported && isAgentQuiet(agent, facts, now)
  const files = facts.live[agent.id]?.files.length ?? 0
  const row = storyRow({
    name: agent.id,
    tone: agent.reported ? 'done' : isQuiet ? 'quiet' : 'run',
    mark: 'dot',
    pill: agent.reported ? 'reported' : isQuiet ? `quiet ${shortSpan(now - sign)}` : 'at work',
    bold: agent.role,
    title: oneLine(agent.reported ? (agent.did ?? 'reported') : agentTitle(agent, facts, isQuiet)),
    meta: !agent.reported && files > 0 ? countOf(files, 'file') : '',
    at: agent.reportedAt ?? new Date(sign).toISOString(),
    ...(agent.reported ? {} : { since: agent.joinedAt }),
    isNow: !agent.reported && !isQuiet,
    thing: { kind: 'run', agent, ...(dispatch ? { dispatch } : {}) },
  })
  const pin = agent.reported ? PIN.rest : PIN.atWork
  return { row, pin, atMs: Date.parse(agent.reportedAt ?? agent.joinedAt), rank: RANK.run, seq: 0 }
}

/** The runs of the piece's agents (`agentRunsOf`); a dispatch nothing answered yet is a run of its own, `sent`. */
function runRows(piece: SitePiece, facts: SiteFacts, now: number): SortableRow[] {
  const runs = agentRunsOf(facts.events)
  const dispatchOfAgent = new Map(
    runs.flatMap((run) => {
      return run.joined?.agent && run.dispatched ? [[run.joined.agent, run.dispatched] as const] : []
    })
  )
  const joined = piece.agents.map((agent) => {
    return runRow({ agent, dispatch: dispatchOfAgent.get(agent.id) }, facts, now)
  })
  const sent = runs
    .flatMap((run) => {
      const isAlone = !run.joined && run.reports.length === 0 && run.dispatched?.work === piece.handle
      return isAlone && run.dispatched ? [run.dispatched] : []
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
      return { row, pin: PIN.rest, atMs: Date.parse(one.at), rank: RANK.run, seq: 0 }
    })
  return [...joined, ...sent]
}

function settledLookupsOf(facts: SiteFacts): SettledLookups {
  const settledHow = new Map<string, string>()
  for (const event of facts.events) {
    if (event.type === 'settled') {
      settledHow.set(event.event, settledHowWords(event.how))
    }
  }
  const open = new Set(
    [
      ...facts.open.questions.map(({ asked }) => {
        return asked
      }),
      ...facts.open.proposals,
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
  const order = a.pin === PIN.forClaude ? a.seq - b.seq : b.atMs - a.atMs || a.rank - b.rank || b.seq - a.seq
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
    return row ? [{ row, pin: PIN.rest, atMs: Date.parse(event.at), rank: RANK.event, seq: index }] : []
  })
  const commits = piece.commits.map((commit, index): SortableRow => {
    return {
      row: commitRow(commit, piece),
      pin: PIN.rest,
      atMs: Date.parse(commit.at),
      rank: RANK.commit,
      seq: piece.commits.length - index,
    }
  })
  const forClaudeRows = piece.forClaude.map((text, index): SortableRow => {
    const row = storyRow({
      name: `for-claude-${index + 1}`,
      tone: 'idle',
      mark: 'ring',
      pill: 'for Claude',
      title: oneLine(text),
      isDim: true,
      thing: { kind: 'claude', text },
    })
    return { row, pin: PIN.forClaude, atMs: 0, rank: RANK.event, seq: index }
  })
  return [...events, ...commits, ...forClaudeRows, ...runRows(piece, facts, now)]
    .sort(byStoryOrder)
    .map(({ row }) => {
      return row
    })
}

/** The names of every row of a piece's page, its tasks and its story: what the address may select. */
export function pieceRowNames(piece: SitePiece, facts: SiteFacts): string[] {
  // The names are of the things, not of the time: any time gives them
  return [...taskRows(piece), ...storyRows(piece, facts, 0)].map((row) => {
    return row.name
  })
}
