/**
 * The number of the next work: from the counter `work` (./countersTable.ts), above every number the events
 * hold, and never one used before. It reads the table `events` and writes `counters`.
 */
import type { DatabaseSync } from 'node:sqlite'
import { WORK_COUNTER } from './countersTable'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { peekCounter } from './countersTable'
import { selectEvents } from './eventsTable'
import { takeCounterNumbers } from './countersTable'
import { withDatabase } from './database'

/** The number of a handle as `workHandle` makes it (`w-7-laws`: 7), read here so that this folder needs no `works/`. */
const HANDLE_NUMBER_PATTERN = /^w-([1-9]\d*)-/

/**
 * Takes the next work's number, in one transaction: one more than the highest the events hold, or the counter's
 * when that is higher (the events of a work closed long ago are deleted, its number is not given again).
 */
export function takeWorkNumber(mainCheckout: string): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      return takeCounterNumbers(db, WORK_COUNTER, { count: 1, atLeast: aboveUsedWorkNumbers(db) })
    })
  })
}

/** The number the next work opened gets, as `takeWorkNumber` would take it now; nothing is taken. */
export function peekWorkNumber(mainCheckout: string): number {
  if (!databaseExists(mainCheckout)) {
    return 1
  }
  return withDatabase(mainCheckout, (db) => {
    return peekCounter(db, WORK_COUNTER, aboveUsedWorkNumbers(db))
  })
}

/** One more than the highest number of a work the events hold: the handles their `work-opened` name. */
function aboveUsedWorkNumbers(db: DatabaseSync): number {
  const used = selectEvents(db).flatMap((event) => {
    const digits =
      event.type === 'work-opened' && event.work ? HANDLE_NUMBER_PATTERN.exec(event.work)?.[1] : undefined
    return digits === undefined ? [] : [Number(digits)]
  })
  return Math.max(0, ...used) + 1
}
