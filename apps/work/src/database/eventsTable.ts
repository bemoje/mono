/**
 * The table `events`: one row an event, in the order written. An event is never changed: what is over is said by a
 * later event. Only what is long over is deleted (`deleteEventsClosedLongAgo`).
 *
 * A question to the owner (`awaiting-owner`, `law-proposal`) and a piece of work get their numbers from a counter
 * (./countersTable.ts), above every number the events hold, and never one used before.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { NewWorkEvent } from '../events/workEvent'
import { PIECE_COUNTER } from './countersTable'
import { QUESTION_COUNTER } from './countersTable'
import type { WorkEvent } from '../events/workEvent'
import { checkedEvent } from '../events/eventFields'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { isUnnumberedQuestion } from '../events/questions'
import { peekCounter } from './countersTable'
import { piecesOf } from '../pieces/pieces'
import { questionNumber } from '../events/questions'
import { randomBytes } from 'node:crypto'
import { takeCounterNumbers } from './countersTable'
import { withDatabase } from './database'
import { withoutLongClosed } from '../events/eventRetention'

/** The ids of one append count up from a random start below this, so that they stay eight hex digits. */
const ID_START_BELOW = 0xf0_00_00_00
const ID_DIGITS = 8

/** Every event of the main checkout, oldest first. A checkout with no database holds none. */
export function readEvents(mainCheckout: string): WorkEvent[] {
  return databaseExists(mainCheckout) ? withDatabase(mainCheckout, selectEvents) : []
}

/** Every event the open database holds, oldest first. */
function selectEvents(db: DatabaseSync): WorkEvent[] {
  return db
    .prepare('SELECT body FROM events ORDER BY seq')
    .all()
    .map((row) => {
      return JSON.parse(String(row.body)) as WorkEvent
    })
}

/**
 * Writes events to the main checkout: each gets its id and time, a question its number. All of them or none.
 * `check` is given the events held, inside the write lock, and refuses by a throw: two writers that settle the same
 * thing at once cannot both pass it. `whenWritten` does what goes with them, still inside the lock: a throw takes them
 * back.
 *
 * @returns The events as written.
 * @throws {Error} When one is of the wrong shape (`checkedEvent`), or `check` or `whenWritten` throws: none is
 *   written then.
 */
export function appendEvents(
  mainCheckout: string,
  events: readonly NewWorkEvent[],
  how: { now?: number; check?: (held: readonly WorkEvent[]) => void; whenWritten?: () => void } = {}
): WorkEvent[] {
  const made = checkAndStamp(events, how.now ?? Date.now())
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      how.check?.(selectEvents(db))
      const written = numberNewQuestions(db, made)
      const insert = db.prepare('INSERT INTO events (id, body) VALUES (?, ?)')
      for (const event of written) {
        insert.run(event.id, JSON.stringify(event))
      }
      how.whenWritten?.()
      return written
    })
  })
}

/** `events` checked and given their time and their ids: `<milliseconds since 1970>-<8 hex digits>`, in order, never the same twice. */
function checkAndStamp(events: readonly NewWorkEvent[], now: number): WorkEvent[] {
  const checked = events.map((event) => {
    return checkedEvent(event)
  })
  const start = randomBytes(4).readUInt32BE() % ID_START_BELOW
  const at = new Date(now).toISOString()
  return checked.map((event, i) => {
    const id = `${Math.floor(now)}-${(start + i).toString(16).padStart(ID_DIGITS, '0')}`
    return { id, at, ...event } as WorkEvent
  })
}

/** Gives each question of `events` that has none its number: taken from the counter, above every number the events hold. */
function numberNewQuestions(db: DatabaseSync, events: readonly WorkEvent[]): WorkEvent[] {
  const count = events.filter(isUnnumberedQuestion).length
  if (count === 0) {
    return [...events]
  }
  const used = [...selectEvents(db), ...events].map((event) => {
    return questionNumber(event) ?? 0
  })
  let next = takeCounterNumbers(db, QUESTION_COUNTER, { count, atLeast: Math.max(0, ...used) + 1 })
  return events.map((event) => {
    return isUnnumberedQuestion(event) ? ({ ...event, q: next++ } as WorkEvent) : event
  })
}

/**
 * Deletes what `withoutLongClosed` leaves out at `now`: only what is open is kept at hand. How many went.
 *
 * @param now - Milliseconds since 1970.
 */
export function deleteEventsClosedLongAgo(mainCheckout: string, now: number): number {
  if (!databaseExists(mainCheckout)) {
    return 0
  }
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      const held = selectEvents(db)
      const kept = new Set(
        withoutLongClosed(held, now).map((event) => {
          return event.id
        })
      )
      const remove = db.prepare('DELETE FROM events WHERE id = ?')
      const gone = held.filter((event) => {
        return !kept.has(event.id)
      })
      for (const event of gone) {
        remove.run(event.id)
      }
      return gone.length
    })
  })
}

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

/** One more than the highest number of a piece the events hold. */
function aboveUsedPieceNumbers(db: DatabaseSync): number {
  const used = piecesOf(selectEvents(db)).map((piece) => {
    return piece.number
  })
  return Math.max(0, ...used) + 1
}
