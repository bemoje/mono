/**
 * The Tasks list and the Works list as rows: the open ones, then those closed this week, each group the newest first.
 * Each row is one task or work of the site's data with the words of its columns. Pure: the same facts and time give
 * the same rows.
 */
import type { Mark } from './look'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { SubtaskProgress } from './workLook'
import type { Tone } from './look'
import type { WorkOrTaskPlace } from './workNames'
import { countOf } from './countOf'
import { stageWords } from './workLook'
import { subtaskProgress } from './workLook'
import { workAgentState } from './workLook'
import { workLook } from './workLook'
import { workOrTaskNameOf } from './workNames'

export type RosterKind = SiteWorkOrTask['kind']

export type RosterGroup = 'open' | 'closed'

/** The groups of a list, in the order the list shows them and the keys move through them. */
export const ROSTER_GROUPS: readonly {
  readonly id: RosterGroup
  readonly title: string
  readonly note?: string
}[] = [
  { id: 'open', title: 'Open', note: 'the newest news first' },
  { id: 'closed', title: 'Closed this week', note: 'the last closed first' },
]

export type RosterRow = {
  /** What the address and the aria ids go by, and `y` copies: `w-12`, `t-3`. */
  readonly name: WorkOrTaskPlace
  readonly group: RosterGroup
  readonly tone: Tone
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** Its commits, in words; none when it has none. */
  readonly commits: string
  /** A work's subtasks done of all; none with no plan, and for a task. */
  readonly progress?: SubtaskProgress
  /** A work's stage in a few words: `subtask 2`, `your review`; none for a task and once closed. */
  readonly stage: string
  /** The time its last column counts from: the last news, or the close. */
  readonly at: string
  /** A closed one is shown dim. */
  readonly isDim: boolean
  readonly item: SiteWorkOrTask
}

function rosterRow(item: SiteWorkOrTask, now: number): RosterRow {
  const progress = subtaskProgress(item)
  const { pill, tone, mark } = workLook(item, workAgentState(item, now), progress)
  return {
    name: workOrTaskNameOf(item),
    group: item.closed ? 'closed' : 'open',
    tone,
    mark,
    pill,
    title: item.title,
    commits: item.commits.length > 0 ? countOf(item.commits.length, 'commit') : '',
    ...(progress ? { progress } : {}),
    stage: stageWords(item),
    at: item.closed?.at ?? item.newsAt,
    isDim: item.closed !== undefined,
    item,
  }
}

/** Newest first. */
function byNewest(a: RosterRow, b: RosterRow): number {
  return b.at.localeCompare(a.at) || b.item.number - a.item.number
}

/**
 * Every row of the list of a kind, in the order of its groups (`ROSTER_GROUPS`).
 *
 * @param now - Milliseconds since the epoch.
 */
export function rosterRows(facts: SiteFacts, kind: RosterKind, now: number): RosterRow[] {
  const rows = [...facts.works, ...facts.tasks]
    .filter((item) => {
      return item.kind === kind
    })
    .map((item) => {
      return rosterRow(item, now)
    })
  return ROSTER_GROUPS.flatMap((group) => {
    return rows
      .filter((row) => {
        return row.group === group.id
      })
      .sort(byNewest)
  })
}

/** The names of every row of the list of a kind: what the address may select. */
export function rosterRowNames(facts: SiteFacts, kind: RosterKind): string[] {
  // The names are of the things, not of the time: any time gives them
  return rosterRows(facts, kind, 0).map((row) => {
    return row.name
  })
}
