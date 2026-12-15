/**
 * The table `events`: one row an event, in the order written. An event is never changed: what is over is said by a
 * later event. Only what is long over is deleted (`deleteEventsClosedLongAgo`).
 *
 * A row of a type of event that is gone is read as none, and deleted by `deleteEventsClosedLongAgo`.
 *
 * A question to the owner (`awaiting-owner`, `law-proposal`) gets its number from a counter (./countersTable.ts),
 * above every number the events hold, and never one used before.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { NewWorkEvent } from '../events/workEvent'
import { QUESTION_COUNTER } from './countersTable'
import type { WorkEvent } from '../events/workEvent'
import { checkedEvent } from '../events/eventFields'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { isEventType } from '../events/eventFields'
import { isUnnumberedQuestion } from '../events/questions'
import { questionNumber } from '../events/questions'
import { isObject } from '@bemoje/is/isObject'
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
export function selectEvents(db: DatabaseSync): WorkEvent[] {
  return db.prepare('SELECT body FROM events ORDER BY seq').all().flatMap(parseEventRow)
}

/** The events the owner wrote after the row `seq`, oldest first. */
export function selectOwnerEventsAfter(db: DatabaseSync, seq: number): WorkEvent[] {
  return db
    .prepare("SELECT body FROM events WHERE seq > ? AND json_extract(body, '$.by') = 'owner' ORDER BY seq")
    .all(seq)
    .flatMap(parseEventRow)
}

/** The `seq` of the last row written, 0 when there is none. */
export function lastEventSeq(db: DatabaseSync): number {
  return Number(db.prepare('SELECT COALESCE(MAX(seq), 0) AS top FROM events').get()?.top ?? 0)
}

/** The event a row holds, or none when its type is gone. */
function parseEventRow(row: Record<string, unknown>): WorkEvent[] {
  const body: unknown = JSON.parse(String(row.body))
  // The cast holds because `appendEvents` writes a body only after `checkedEvent` passed it, and its type is known
  return isEventType(typeOfBody(body)) ? [body as WorkEvent] : []
}

function typeOfBody(body: unknown): unknown {
  return isObject(body) ? body.type : undefined
}

/** The ids of the rows whose type of event is gone. */
function idsOfGoneTypes(db: DatabaseSync): string[] {
  return db
    .prepare('SELECT id, body FROM events')
    .all()
    .flatMap((row) => {
      return isEventType(typeOfBody(JSON.parse(String(row.body)))) ? [] : [String(row.id)]
    })
}

/**
 * Writes events to the main checkout: each gets its id and time, a question its number. All of them or none.
 * `check` is given the events held, inside the write lock, and refuses by a throw: two writers that settle the same
 * thing at once cannot both pass it. `whenWritten` does what goes with them, still inside the lock: a throw takes them
 * back.
 *
 * @param how.now - Milliseconds since 1970.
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
    // The cast holds because the id and the time are what a new event lacks of a written one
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
    // The cast holds because only a question, whose type has `q`, is given one
    return isUnnumberedQuestion(event) ? ({ ...event, q: next++ } as WorkEvent) : event
  })
}

/**
 * Deletes what `withoutLongClosed` leaves out at `now`: only what is open is kept at hand; and the rows of a type of
 * event that is gone. How many went.
 *
 * @param now - Milliseconds since 1970.
 */
export function deleteEventsClosedLongAgo(mainCheckout: string, now = Date.now()): number {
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
      const gone = [
        ...idsOfGoneTypes(db),
        ...held.flatMap((event) => {
          return kept.has(event.id) ? [] : [event.id]
        }),
      ]
      for (const id of gone) {
        remove.run(id)
      }
      return gone.length
    })
  })
}
