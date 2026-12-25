/**
 * The number of the next work or task, each kind with its own counter (./countersTable.ts): above every number the
 * events of its opening hold, and never one used before, also by two opened at once. It reads the table `events` and
 * writes `counters`.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { WrittenEvent } from '../events/writtenEvent'
import { TASK_COUNTER } from './countersTable'
import { WORK_COUNTER } from './countersTable'
import { inWriteTransaction } from './database'
import { selectEvents } from './eventsTable'
import { takeCounterNumbers } from './countersTable'
import { withDatabase } from './database'

/** What is numbered: a work (`w-7-laws`) or a task (`t-7-fix`). */
export type HandleKind = 'work' | 'task'

const COUNTER_OF_KIND: Readonly<Record<HandleKind, string>> = { work: WORK_COUNTER, task: TASK_COUNTER }

/**
 * The number of a handle of `kind` as ../works/workNames.ts makes it (`w-7-laws`, `t-7-fix`: 7), read here so that
 * this folder needs no `works/`.
 */
const HANDLE_NUMBER_PATTERN_OF_KIND: Readonly<Record<HandleKind, RegExp>> = {
  work: /^w-([1-9]\d*)-/,
  task: /^t-([1-9]\d*)-/,
}

/**
 * Takes the next number of `kind`, in one transaction: one more than the highest its events hold, or the counter's
 * when that is higher (the events of one closed long ago are deleted, its number is not given again).
 */
export function takeNumber(mainCheckout: string, kind: HandleKind): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      return takeCounterNumbers(db, COUNTER_OF_KIND[kind], { count: 1, atLeast: aboveUsedNumbers(db, kind) })
    })
  })
}

/** One more than the highest number of `kind` the events hold: the handles their `work-opened` or `task-opened` name. */
function aboveUsedNumbers(db: DatabaseSync, kind: HandleKind): number {
  const used = selectEvents(db).flatMap((event) => {
    const handle = handleOpened(event, kind)
    const digits = handle === undefined ? undefined : HANDLE_NUMBER_PATTERN_OF_KIND[kind].exec(handle)?.[1]
    return digits === undefined ? [] : [Number(digits)]
  })
  return Math.max(0, ...used) + 1
}

/** The handle of `kind` an event opens; none of any other event. */
function handleOpened(event: WrittenEvent, kind: HandleKind): string | undefined {
  if (kind === 'work') {
    return event.type === 'work-opened' ? event.work : undefined
  }
  return event.type === 'task-opened' ? event.task : undefined
}
