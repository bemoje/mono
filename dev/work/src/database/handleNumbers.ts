import type { DatabaseSync } from 'node:sqlite'
import type { WrittenEvent } from '../events/writtenEvent'
import { QUEUED_COUNTER } from './countersTable'
import { TASK_COUNTER } from './countersTable'
import { WORK_COUNTER } from './countersTable'
import { inWriteTransaction } from './database'
import { selectEvents } from './eventsTable'
import { takeCounterNumbers } from './countersTable'
import { withDatabase } from './database'

/** What is numbered: a work (`w-7-laws`), a task (`t-7-fix`) or a queued item (`b-7-new-command`). */
export type HandleKind = 'work' | 'task' | 'queued'

const COUNTER_OF_KIND: Readonly<Record<HandleKind, string>> = {
  work: WORK_COUNTER,
  task: TASK_COUNTER,
  queued: QUEUED_COUNTER,
}

// The number in a handle (`w-7-laws`, `t-7-fix`: 7), read here so that the
// database code depends on nothing of the works
const HANDLE_NUMBER_PATTERN_OF_KIND: Readonly<Record<HandleKind, RegExp>> = {
  work: /^w-([1-9]\d*)-/,
  task: /^t-([1-9]\d*)-/,
  queued: /^b-([1-9]\d*)-/,
}

/**
 * Takes the next number of `kind`, in one transaction: one more than the
 * highest its events hold, or the counter's when that is higher (the events of
 * one closed long ago are deleted, its number is not given again). Each kind has
 * a counter of its own, and two opened at once get different numbers.
 */
export function takeNumber(mainCheckout: string, kind: HandleKind): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      return takeCounterNumbers(db, COUNTER_OF_KIND[kind], { count: 1, atLeast: aboveUsedNumbers(db, kind) })
    })
  })
}

// One more than the highest number of `kind` the events hold: the handles their
// opening names
function aboveUsedNumbers(db: DatabaseSync, kind: HandleKind): number {
  const used = selectEvents(db).flatMap((event) => {
    const handle = handleOpened(event, kind)
    const digits = handle === undefined ? undefined : HANDLE_NUMBER_PATTERN_OF_KIND[kind].exec(handle)?.[1]
    return digits === undefined ? [] : [Number(digits)]
  })
  return Math.max(0, ...used) + 1
}

// The handle of `kind` an event opens; none of any other event
function handleOpened(event: WrittenEvent, kind: HandleKind): string | undefined {
  switch (kind) {
    case 'work': {
      return event.type === 'work-opened' ? event.work : undefined
    }
    case 'task': {
      return event.type === 'task-opened' ? event.task : undefined
    }
    case 'queued': {
      return event.type === 'queued' ? event.queued : undefined
    }
  }
}
