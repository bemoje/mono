import type { DatabaseSync } from 'node:sqlite'

/** The counter of the questions to the owner. */
export const QUESTION_COUNTER = 'question'
/** The counter of the works: stored as 'work', its name from before works were called so. */
export const WORK_COUNTER = 'work'
/** The counter of the tasks. */
export const TASK_COUNTER = 'task'
/** The counter of the queued items. */
export const QUEUED_COUNTER = 'queued'

// The number the counter gives next, or `atLeast` when that is higher; nothing
// is taken
function peekCounter(db: DatabaseSync, name: string, atLeast: number): number {
  const row = db.prepare('SELECT next FROM counters WHERE name = ?').get(name)
  return Math.max(typeof row?.next === 'number' ? row.next : 1, atLeast)
}

/**
 * Takes numbers of the counter `name`, as many as `take` says, to be run in a
 * write transaction: the first is the counter's next, or the lowest `take`
 * allows when that is higher (the counter is new, or behind what is already
 * used). Gives the first. A number taken is never given again.
 */
export function takeCounterNumbers(
  db: DatabaseSync,
  name: string,
  take: { count: number; atLeast: number }
): number {
  const first = peekCounter(db, name, take.atLeast)
  db.prepare(
    'INSERT INTO counters (name, next) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET next = excluded.next'
  ).run(name, first + take.count)
  return first
}
