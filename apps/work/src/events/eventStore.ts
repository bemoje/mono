/**
 * Where the events are kept: the table `events` of the database of the work, one row an event,
 * in the order written. An event is never changed: what is over is said by a later event. Only what is long over is
 * removed (`dropClosedLongAgo`).
 *
 * A question to the owner (`awaiting-owner`, `law-proposal`) gets its number when it is written: the next of a
 * counter, and never one used before.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { NewWorkEvent } from './workEvents'
import type { WorkEvent } from './workEvents'
import { checkedEvent } from './workEvents'
import { hasWorkDb } from './workDb'
import { inWriteTransaction } from './workDb'
import { isQuestionToNumber } from './workEvents'
import { questionNumber } from './workEvents'
import { randomBytes } from 'node:crypto'
import { takeNumbers } from './workDb'
import { withWorkDb } from './workDb'
import { withoutLongClosed } from './workEvents'

const QUESTION_COUNTER = 'question'
/** The ids of one append count up from a random start below this, so that they stay eight hex digits. */
const ID_START_BELOW = 0xf0_00_00_00
const ID_DIGITS = 8

/** Every event the open database holds, oldest first: for a reader inside a transaction of its own. */
export function readEventsIn(db: DatabaseSync): WorkEvent[] {
  return db
    .prepare('SELECT body FROM events ORDER BY seq')
    .all()
    .map((row) => {
      return JSON.parse(String(row.body)) as WorkEvent
    })
}

/** Every event of the main checkout, oldest first. A checkout with no database holds none. */
export function readEvents(main: string): WorkEvent[] {
  return hasWorkDb(main) ? withWorkDb(main, readEventsIn) : []
}

/** `events` checked and given their time and their ids: `<milliseconds since 1970>-<8 hex digits>`, in order, never the same twice. */
function stamped(events: readonly NewWorkEvent[], now: number): WorkEvent[] {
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

/** Gives each question of `events` that has none its number: the counter's next, above every number the events hold. */
function numbered(db: DatabaseSync, events: readonly WorkEvent[]): WorkEvent[] {
  const count = events.filter(isQuestionToNumber).length
  if (count === 0) {
    return [...events]
  }
  const used = [...readEventsIn(db), ...events].map((event) => {
    return questionNumber(event) ?? 0
  })
  let next = takeNumbers(db, QUESTION_COUNTER, { count, atLeast: Math.max(0, ...used) + 1 })
  return events.map((event) => {
    return isQuestionToNumber(event) ? ({ ...event, q: next++ } as WorkEvent) : event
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
  main: string,
  events: readonly NewWorkEvent[],
  how: { now?: number; check?: (held: readonly WorkEvent[]) => void; whenWritten?: () => void } = {}
): WorkEvent[] {
  const made = stamped(events, how.now ?? Date.now())
  return withWorkDb(main, (db) => {
    return inWriteTransaction(db, () => {
      how.check?.(readEventsIn(db))
      const written = numbered(db, made)
      const insert = db.prepare('INSERT INTO events (id, body) VALUES (?, ?)')
      for (const event of written) {
        insert.run(event.id, JSON.stringify(event))
      }
      how.whenWritten?.()
      return written
    })
  })
}

/** Removes what `withoutLongClosed` leaves out at `now`: only what is open is kept at hand. How many went. */
export function dropClosedLongAgo(main: string, now: number): number {
  if (!hasWorkDb(main)) {
    return 0
  }
  return withWorkDb(main, (db) => {
    return inWriteTransaction(db, () => {
      const held = readEventsIn(db)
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
