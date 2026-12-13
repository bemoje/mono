/**
 * The number of the next piece of work: from the counter `work` (./countersTable.ts), above every number the events
 * hold, and never one used before. It reads the table `events` and writes `counters`.
 */
import type { DatabaseSync } from 'node:sqlite'
import { PIECE_COUNTER } from './countersTable'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { peekCounter } from './countersTable'
import { selectEvents } from './eventsTable'
import { takeCounterNumbers } from './countersTable'
import { withDatabase } from './database'

/** The number of a handle as `pieceHandle` makes it (`w-7-laws`: 7), read here so that this folder needs no `pieces/`. */
const HANDLE_NUMBER_PATTERN = /^w-([1-9]\d*)-/

/**
 * Takes the next piece's number, in one transaction: one more than the highest the events hold, or the counter's
 * when that is higher (the events of a piece closed long ago are deleted, its number is not given again).
 */
export function takePieceNumber(mainCheckout: string): number {
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      return takeCounterNumbers(db, PIECE_COUNTER, { count: 1, atLeast: aboveUsedPieceNumbers(db) })
    })
  })
}

/** The number the next piece opened gets, as `takePieceNumber` would take it now; nothing is taken. */
export function peekPieceNumber(mainCheckout: string): number {
  if (!databaseExists(mainCheckout)) {
    return 1
  }
  return withDatabase(mainCheckout, (db) => {
    return peekCounter(db, PIECE_COUNTER, aboveUsedPieceNumbers(db))
  })
}

/** One more than the highest number of a piece the events hold: the handles their `work-opened` name. */
function aboveUsedPieceNumbers(db: DatabaseSync): number {
  const used = selectEvents(db).flatMap((event) => {
    const digits =
      event.type === 'work-opened' && event.work ? HANDLE_NUMBER_PATTERN.exec(event.work)?.[1] : undefined
    return digits === undefined ? [] : [Number(digits)]
  })
  return Math.max(0, ...used) + 1
}
