import { localDayOf } from '../events/localDayOf'

/** What the order of a row of the front page is decided by. */
export type RowPlacing = {
  /** Running, up next, or done today. */
  readonly group: 'running' | 'next' | 'done'
  /** A held work or task is up next as what it is. */
  readonly kind: 'work' | 'task' | 'queued' | 'spec'
  /** When it was opened, queued or written; of one done, when it closed. ISO. */
  readonly since: string
}

const RANK_OF_GROUP = { running: 0, next: 1, done: 2 } as const
// Up next: the held, then the queued, then the specs not opened
const RANK_OF_NEXT = { work: 0, task: 0, queued: 1, spec: 2 } as const

/**
 * The order of the rows of the front page: the running, the newest opened first, so that none jumps while agents work;
 * then what is up next, the held, the queued, the specs, each the oldest first; then what was done today, the newest
 * first.
 */
export function compareWorkRows(one: RowPlacing, other: RowPlacing): number {
  const byGroup = RANK_OF_GROUP[one.group] - RANK_OF_GROUP[other.group]
  if (byGroup !== 0) {
    return byGroup
  }
  if (one.group === 'next') {
    return RANK_OF_NEXT[one.kind] - RANK_OF_NEXT[other.kind] || one.since.localeCompare(other.since)
  }
  return other.since.localeCompare(one.since)
}

/** Whether what closed at `closedAt` (ISO) was done today, by the local day. */
export function isDoneToday(
  closedAt: string,
  /** Milliseconds since 1970. */
  now: number
): boolean {
  return localDayOf(new Date(closedAt)) === localDayOf(new Date(now))
}
