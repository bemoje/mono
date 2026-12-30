import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteCommit } from '../../../src/server/siteFacts'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePaper } from '../../../src/server/siteFacts'
import type { SiteWork } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { SiteSubtask } from '../../../src/server/siteFacts'
import type { Mark } from './look'
import type { Tone } from './look'
import { SPEC_FILE_NAME } from '../../../src/works/workNames'
import { countOf } from '../../../src/countOf'
import { questionName } from './questionNames'
import { settledHowWords } from './settlements'
import { shortSha } from './workNames'
import { subtaskModelWords } from './workLook'
import { agentRunsOf } from './agentRuns'
import { AGENT_LOOK } from './agentLook'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { gatedNameOf } from '../../../src/works/gatePasses'
import { agentTitle } from './agentLook'

export type WorkSection = 'subtasks' | 'story' | 'papers'

// The one thing of the site's data a row stands for.
type WorkThing =
  | { readonly kind: 'subtask'; readonly subtask: SiteSubtask }
  | { readonly kind: 'commit'; readonly commit: SiteCommit }
  | { readonly kind: 'event'; readonly event: SiteEvent }
  | { readonly kind: 'run'; readonly agent?: SiteAgent; readonly dispatch?: SiteEvent }
  | { readonly kind: 'claude'; readonly text: string }
  | { readonly kind: 'paper'; readonly paper: SitePaper }

export type WorkRow = {
  /**
   * What the address, the aria ids and the copy key go by: `subtask-3`, a sha, an event's id, an agent's id,
   * `for-claude-1`, a paper's path.
   */
  readonly name: string
  readonly section: WorkSection
  /** A subtask's number; nothing in the story. */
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
  /** The fourth column: a subtask's commit, a commit's subtask, a question's state, an agent's files. */
  readonly meta: string
  /** When it came about; none for a subtask not begun and for what is for Claude. */
  readonly at?: string
  /** From when its age counts: an agent running. */
  readonly since?: string
  /** An agent running: its time says now. */
  readonly isNow: boolean
  /** Not begun, or for Claude: shown dim. */
  readonly isDim: boolean
  readonly thing: WorkThing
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

// Where a row of the story is pinned: an agent running on top, then what is for
// Claude, then the rest by time.
const PIN = { running: 0, forClaude: 1, rest: 2 } as const
// What comes first of two things that share a time.
const RANK = { run: 0, commit: 1, event: 2 } as const

type SortableRow = {
  readonly row: WorkRow
  readonly pin: (typeof PIN)[keyof typeof PIN]
  // When it came about, in milliseconds since the epoch.
  readonly atMs: number
  readonly rank: (typeof RANK)[keyof typeof RANK]
  // Within its kind: a later thing has the higher number.
  readonly seq: number
}

// What an event of each type says in the story; none for one that another row
// says.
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
  'work-landed': () => {
    return { pill: 'landed', tone: 'done', mark: 'dot', title: 'in the dev of the origin' }
  },
  'task-opened': (event) => {
    return { pill: 'opened', title: event.title }
  },
  'task-closed': (event) => {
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
  'held': (event) => {
    return { pill: 'held', title: `until ${event.until}` }
  },
  'queued': () => {
    return undefined
  },
  'start-asked': () => {
    return { pill: 'start asked', title: 'asked on the site to start it' }
  },
  'started': (event) => {
    return { pill: 'started', title: event.queued ? `what was queued as ${event.queued}` : 'its hold is over' }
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
  'note': (event) => {
    return { pill: 'note', title: event.text }
  },
  'subtask-done': (event) => {
    const done = event.subtask === undefined ? 'a subtask' : `subtask ${event.subtask}`
    return {
      pill: 'subtask done',
      tone: 'done',
      mark: 'dot',
      title: `${done}: ${event.why}`,
      meta: done,
    }
  },
  'commit-placed': () => {
    return undefined
  },
  // Of no work or task by itself: its row is made of a work's or a task's gate
  // passes
  'gate-passed': (event) => {
    return {
      pill: 'gate passed',
      tone: 'done',
      mark: 'dot',
      mono: gatedNameOf(event),
      title: `yarn ${event.gate}`,
      ...(event.branch ? { note: event.branch } : {}),
    }
  },
}

function monoOfQuestion(event: SiteEvent): Pick<StoryLook, 'mono'> {
  const mono = questionName(event)
  return mono === undefined ? {} : { mono }
}

// The handle of the work or task an event is of.
function ownerOf(event: SiteEvent | undefined): string | undefined {
  return event?.work ?? event?.task
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function subtaskPill(subtask: SiteSubtask): Pick<WorkRow, 'pill' | 'tone' | 'mark'> {
  if (subtask.state === 'done') {
    return { pill: 'done', tone: 'done', mark: 'dot' }
  }
  const [first, ...others] = subtask.waitsOn
  if (first !== undefined) {
    return { pill: `waits on Q${first}${others.length ? ` +${others.length}` : ''}`, tone: 'attn', mark: 'dot' }
  }
  return subtask.state === 'now'
    ? { pill: 'now', tone: 'run', mark: 'dot' }
    : { pill: 'to do', tone: 'idle', mark: 'ring' }
}

function subtaskRow(subtask: SiteSubtask, work: SiteWork): WorkRow {
  const commit = work.commits.find((one) => {
    return one.sha === subtask.commits[0]
  })
  const more = subtask.commits.length - 1
  const at = commit?.at ?? subtask.markedDone?.at
  const commitMeta = commit ? `${shortSha(commit.sha)}${more > 0 ? ` +${more}` : ''}` : undefined
  const meta = commitMeta ?? (subtask.markedDone ? 'no commit' : '')
  return {
    name: `subtask-${subtask.n}`,
    section: 'subtasks',
    label: String(subtask.n),
    ...subtaskPill(subtask),
    mono: subtask.kind,
    title: subtask.title,
    ...(subtaskModelWords(subtask) ? { note: subtaskModelWords(subtask) } : {}),
    meta,
    ...(at ? { at } : {}),
    isNow: false,
    isDim: subtask.state === 'todo' && subtask.waitsOn.length === 0,
    thing: { kind: 'subtask', subtask },
  }
}

/** The subtasks of the work's definition, one row each, in its order; none with no definition, and none for a task. */
export function subtaskRows(item: SiteWorkOrTask): WorkRow[] {
  return item.kind === 'task'
    ? []
    : item.subtasks.map((subtask) => {
        return subtaskRow(subtask, item)
      })
}

/** The papers of the work or task the rule lets be named, one row each, in the order the data lists them. */
export function paperRows(work: SiteWorkOrTask): WorkRow[] {
  return work.papers.map((paper) => {
    return {
      name: paper.path,
      section: 'papers',
      label: '',
      tone: paper.unreadable ? 'attn' : 'idle',
      mark: 'ring',
      pill: paperKindOf(paper, work),
      title: paper.name,
      ...(paper.unreadable ? { note: paper.unreadable } : {}),
      meta: paper.bytes === undefined ? '' : paperSizeWords(paper.bytes),
      isNow: false,
      isDim: false,
      thing: { kind: 'paper', paper },
    }
  })
}

const GATE_LOG_NAME_PATTERN = /^gate-.*\.log$/

function paperKindOf(paper: SitePaper, work: SiteWorkOrTask): string {
  if (work.kind === 'work' && paper.path === work.design) {
    return 'design'
  }
  if (work.kind === 'work' && paper.path === work.plan) {
    return 'plan'
  }
  if (GATE_LOG_NAME_PATTERN.test(paper.name)) {
    return 'gate log'
  }
  return paper.name === SPEC_FILE_NAME ? 'spec' : 'paper'
}

const KILOBYTE = 1024

/** A paper's size in words: `226 bytes`, `300 KB`. */
export function paperSizeWords(bytes: number): string {
  return bytes < KILOBYTE ? `${bytes} bytes` : `${Math.round(bytes / KILOBYTE)} KB`
}

/** What the work's empty list of subtasks says: that its spec has no subtask line yet; and where its design is. */
export function noSubtasksWords(work: Pick<SiteWork, 'design'>): string {
  const why = 'No subtasks yet: they come from the "### Subtask N: <title> (<kind>, <model>)" lines of its spec.'
  return work.design ? `${why} Its design is under Design (d).` : why
}

type StoryDraft = Pick<WorkRow, 'name' | 'tone' | 'mark' | 'pill' | 'title' | 'thing'> & Partial<WorkRow>

function storyRow(row: StoryDraft): WorkRow {
  return { section: 'story', label: '', meta: '', isNow: false, isDim: false, ...row }
}

function eventRow(event: SiteEvent, lookups: SettledLookups): WorkRow | undefined {
  // The cast holds because the table's function for a type takes the event of
  // that type, which event is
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

function commitRow(commit: SiteCommit, item: SiteWorkOrTask): WorkRow {
  const hasPlan = subtasksOf(item).length > 0
  const isUnplaced = commit.subtask === undefined && !commit.merge
  return storyRow({
    name: commit.sha,
    tone: 'idle',
    mark: 'ring',
    pill: commit.merge ? 'merge' : 'commit',
    mono: shortSha(commit.sha),
    title: oneLine(commit.subject),
    meta:
      typeof commit.subtask === 'number'
        ? `subtask ${commit.subtask}`
        : hasPlan && !commit.merge
          ? 'no subtask'
          : '',
    at: commit.at,
    isDim: hasPlan && isUnplaced,
    thing: { kind: 'commit', commit },
  })
}

// The subtasks of a work's definition; a task has none.
function subtasksOf(item: SiteWorkOrTask): readonly SiteSubtask[] {
  return item.kind === 'task' ? [] : item.subtasks
}

// An agent of the work, and the dispatch that sent it when one is known.
type AgentOfRun = { readonly agent: SiteAgent; readonly dispatch: SiteEvent | undefined }

function runRow(run: AgentOfRun, facts: SiteFacts, now: number): SortableRow {
  const { agent, dispatch } = run
  const state = agentStateAt(agent, now)
  const isRunning = state === 'running'
  const files = facts.live[agent.id]?.files.length ?? 0
  const at = agent.reportedAt ?? agent.lastSignAt
  const row = storyRow({
    name: agent.id,
    ...AGENT_LOOK[state],
    mark: 'dot',
    bold: agent.role,
    title: oneLine(agentTitle(agent, facts, now)),
    meta: isRunning && files > 0 ? countOf(files, 'file') : '',
    at,
    ...(isRunning ? { since: agent.joinedAt } : {}),
    isNow: isRunning,
    thing: { kind: 'run', agent, ...(dispatch ? { dispatch } : {}) },
  })
  return isRunning
    ? { row, pin: PIN.running, atMs: Date.parse(agent.joinedAt), rank: RANK.run, seq: 0 }
    : { row, pin: PIN.rest, atMs: Date.parse(at), rank: RANK.run, seq: 0 }
}

// The runs of the agents of a work or a task; a dispatch nothing answered yet
// is a run of its own, still sent.
function runRows(work: SiteWorkOrTask, facts: SiteFacts, now: number): SortableRow[] {
  const runs = agentRunsOf(facts.events)
  const dispatchOfAgent = new Map(
    runs.flatMap((run) => {
      return run.joined?.agent && run.dispatched ? [[run.joined.agent, run.dispatched] as const] : []
    })
  )
  const joined = work.agents.map((agent) => {
    return runRow({ agent, dispatch: dispatchOfAgent.get(agent.id) }, facts, now)
  })
  const sent = runs
    .flatMap((run) => {
      const isAlone = !run.joined && run.reports.length === 0 && ownerOf(run.dispatched) === work.handle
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
 * The story, newest first: agents running, then what is for Claude, then everything else by its time: events,
 * commits, gate passes and agent runs in one list.
 * - An agent's dispatch, join and report are one row, its run.
 * - A commit that carries a subtask is one row, and the subtask's row names it.
 * - An event that only says what another row says is no row.
 * - A gate pass is a row of the story of the work or task whose commit it is of.
 * The same facts and time give the same rows in the same order.
 */
export function storyRows(
  work: SiteWorkOrTask,
  facts: SiteFacts,
  /** Milliseconds since the epoch. */
  now: number
): WorkRow[] {
  const lookups = settledLookupsOf(facts)
  const passes = new Set(
    work.gatePasses.map((pass) => {
      return pass.id
    })
  )
  const events = facts.events.flatMap((event, index): SortableRow[] => {
    const isOfWork = ownerOf(event) === work.handle || passes.has(event.id)
    const row = isOfWork ? eventRow(event, lookups) : undefined
    return row ? [{ row, pin: PIN.rest, atMs: Date.parse(event.at), rank: RANK.event, seq: index }] : []
  })
  const commits = work.commits.map((commit, index): SortableRow => {
    return {
      row: commitRow(commit, work),
      pin: PIN.rest,
      atMs: Date.parse(commit.at),
      rank: RANK.commit,
      seq: work.commits.length - index,
    }
  })
  const forClaudeRows = work.forClaude.map((text, index): SortableRow => {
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
  return [...events, ...commits, ...forClaudeRows, ...runRows(work, facts, now)]
    .sort(byStoryOrder)
    .map(({ row }) => {
      return row
    })
}

/** The names of every row of a work or a task, its subtasks, its story and its papers: what the address may show. */
export function workRowNames(work: SiteWorkOrTask, facts: SiteFacts): string[] {
  // The names are of the things, not of the time: any time gives them
  return [...subtaskRows(work), ...storyRows(work, facts, 0), ...paperRows(work)].map((row) => {
    return row.name
  })
}
