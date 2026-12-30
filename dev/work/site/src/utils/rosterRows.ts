import type { Mark } from './look'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteGroup } from '../../../src/server/siteFacts'
import type { SiteQueued } from '../../../src/server/siteFacts'
import type { SiteSpec } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { SubtaskProgress } from './workLook'
import type { Tone } from './look'
import { countOf } from '../../../src/countOf'
import { holdWords } from './workLook'
import { queuedNameOf } from './workNames'
import { stageWords } from './workLook'
import { subtaskProgress } from './workLook'
import { workAgentState } from './workLook'
import { workLook } from './workLook'
import { workOrTaskNameOf } from './workNames'

export type RosterKind = SiteWorkOrTask['kind']

/** The groups of a list, in the order the list shows them and the keys move through them. */
export const ROSTER_GROUPS: readonly {
  readonly id: SiteGroup
  readonly title: string
  readonly note: string
  /** What waits is shown the oldest first; the others the newest. */
  readonly isOldestFirst?: true
}[] = [
  { id: 'backlog', title: 'Backlog', note: 'not started: the oldest first', isOldestFirst: true },
  { id: 'in-progress', title: 'In progress', note: 'the newest news first' },
  { id: 'paused', title: 'Paused', note: 'begun, and on hold: the oldest first', isOldestFirst: true },
  { id: 'waiting', title: 'Waiting on you', note: 'the newest news first' },
  { id: 'done', title: 'Done', note: 'closed this week, the last first' },
]

/** What is no work or task yet: a queued item, or a spec whose work is not opened. */
export type WaitingThing =
  { readonly kind: 'queued'; readonly queued: SiteQueued } | { readonly kind: 'spec'; readonly spec: SiteSpec }

export type RosterRow = {
  /** What the address and the aria ids go by, and the copy key copies: `w-12`, `t-3`, `b-2`, a spec's path. */
  readonly name: string
  /** What the first column says. */
  readonly label: string
  readonly group: SiteGroup
  readonly tone: Tone
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** Its commits, in words; none when it has none. */
  readonly commits: string
  /** A work's subtasks done of all; none with no plan, and for a task. */
  readonly progress?: SubtaskProgress
  /** A work's stage in a few words, `subtask 2`, `your review`, or until what it is held; none for a task and once closed. */
  readonly stage: string
  /** When it was opened, queued or written: ISO. */
  readonly since: string
  /** The time its last column counts from: the last news, or the close. */
  readonly at: string
  /** A closed one is shown dim. */
  readonly isDim: boolean
  /** The work or task it is. */
  readonly item?: SiteWorkOrTask
  /** What it is when it is no work or task yet. */
  readonly waiting?: WaitingThing
}

function rosterRow(item: SiteWorkOrTask, now: number): RosterRow {
  const progress = subtaskProgress(item)
  const { pill, tone, mark } = workLook(item, workAgentState(item, now), progress)
  const name = workOrTaskNameOf(item)
  return {
    name,
    label: name,
    group: item.group,
    tone,
    mark,
    pill,
    title: item.title,
    commits: item.commits.length > 0 ? countOf(item.commits.length, 'commit') : '',
    ...(progress ? { progress } : {}),
    stage: item.hold ? holdWords(item.hold, now) : stageWords(item),
    since: item.openedAt,
    at: item.closed?.at ?? item.newsAt,
    isDim: item.closed !== undefined,
    item,
  }
}

const WAITING_LOOK = { tone: 'idle', mark: 'ring', commits: '', stage: '', isDim: false } as const

function queuedRow(queued: SiteQueued): RosterRow {
  const name = queuedNameOf(queued)
  return {
    ...WAITING_LOOK,
    name,
    label: name,
    group: queued.group,
    pill: queued.startedAt ? 'started' : 'queued',
    title: queued.title,
    since: queued.queuedAt,
    at: queued.startedAt ?? queued.queuedAt,
    waiting: { kind: 'queued', queued },
  }
}

function specRow(spec: SiteSpec): RosterRow {
  return {
    ...WAITING_LOOK,
    name: spec.path,
    label: 'spec',
    group: 'backlog',
    pill: 'spec',
    title: spec.title,
    since: spec.writtenAt,
    at: spec.writtenAt,
    waiting: { kind: 'spec', spec },
  }
}

function byNewest(a: RosterRow, b: RosterRow): number {
  return b.at.localeCompare(a.at) || (b.item?.number ?? 0) - (a.item?.number ?? 0)
}

function byOldest(a: RosterRow, b: RosterRow): number {
  return a.since.localeCompare(b.since)
}

/**
 * Every row of the list of a kind, in the order of its groups. A queued item may become a work or a task, so both lists
 * have it; a spec becomes a work. The same facts and time give the same rows.
 */
export function rosterRows(
  facts: SiteFacts,
  kind: RosterKind,
  /** Milliseconds since the epoch. */
  now: number
): RosterRow[] {
  const items = kind === 'work' ? facts.works : facts.tasks
  const rows = [
    ...items.map((item) => {
      return rosterRow(item, now)
    }),
    ...facts.queued.map(queuedRow),
    ...(kind === 'work' ? facts.specs.map(specRow) : []),
  ]
  return ROSTER_GROUPS.flatMap((group) => {
    return rows
      .filter((row) => {
        return row.group === group.id
      })
      .sort(group.isOldestFirst ? byOldest : byNewest)
  })
}

/** The names of every row of the list of a kind: what the address may select. */
export function rosterRowNames(facts: SiteFacts, kind: RosterKind): string[] {
  // The names are of the things, not of the time: any time gives them
  return rosterRows(facts, kind, 0).map((row) => {
    return row.name
  })
}
