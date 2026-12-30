import type { QueuedItem } from '../queue/queuedItems'
import type { StatusFacts } from './gatherStatus'
import type { TaskStatus } from './gatherStatus'
import type { WaitingSpec } from '../works/waitingSpecs'
import type { WorkStatus } from './gatherStatus'

/** Where a thing stands, in the order the status and the site show it. */
export const STATUS_GROUPS = ['backlog', 'in-progress', 'paused', 'waiting', 'done'] as const
export type StatusGroup = (typeof STATUS_GROUPS)[number]

/** One thing of the status, with the group it stands in. */
export type StatusEntry = {
  readonly group: StatusGroup
  /** When it came about: a group that waits is shown the oldest first. */
  readonly at: string
} & (
  | { readonly kind: 'work'; readonly status: WorkStatus }
  | { readonly kind: 'task'; readonly status: TaskStatus }
  | { readonly kind: 'queued'; readonly item: QueuedItem }
  | { readonly kind: 'spec'; readonly spec: WaitingSpec }
)

/** The group of an open work or task. A hold goes before what waits on the owner: nothing of it is to be done now. */
export function groupOfOpen(standing: {
  readonly isHeld: boolean
  readonly hasCommits: boolean
  /** Whether its next step is the owner's. */
  readonly isOwnersTurn: boolean
}): StatusGroup {
  if (standing.isHeld) {
    return standing.hasCommits ? 'paused' : 'backlog'
  }
  return standing.isOwnersTurn ? 'waiting' : 'in-progress'
}

/** The group of a queued item that is still its own: started, it is in progress until it is tied to what it became. */
export function groupOfQueued(item: QueuedItem): StatusGroup {
  return item.startedAt === undefined ? 'backlog' : 'in-progress'
}

/**
 * Every work, task, queued item and waiting spec, group by group: the backlog and the paused the oldest first, the
 * others the works before the tasks.
 */
export function statusEntries(facts: StatusFacts): StatusEntry[] {
  const entries: StatusEntry[] = [
    ...facts.works.map((status) => {
      return { kind: 'work', status, group: status.group, at: status.work.openedAt } as const
    }),
    ...facts.tasks.map((status) => {
      return { kind: 'task', status, group: status.group, at: status.task.openedAt } as const
    }),
    ...facts.queued.map((item) => {
      return { kind: 'queued', item, group: groupOfQueued(item), at: item.queuedAt } as const
    }),
    ...facts.specs.map((spec) => {
      return { kind: 'spec', spec, group: 'backlog', at: spec.writtenAt } as const
    }),
  ]
  return STATUS_GROUPS.flatMap((group) => {
    const own = entries.filter((entry) => {
      return entry.group === group
    })
    return group === 'backlog' || group === 'paused' ? own.sort(byOldest) : own
  })
}

function byOldest(a: StatusEntry, b: StatusEntry): number {
  return a.at.localeCompare(b.at)
}
