/**
 * The table `told`: what each session has been told of the owner's doings on the site, one row a session, holding the
 * last event (its `seq`) the session has been told of up to. Marks of sessions not heard from for a week are deleted
 * in the write that saves one.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { WrittenEvent } from '../events/writtenEvent'
import { databaseExists } from './database'
import { daysToMs } from '@bemoje/date/daysToMs'
import { inWriteTransaction } from './database'
import { lastEventSeq } from './eventsTable'
import { selectOwnerEventsAfter } from './eventsTable'
import { withDatabase } from './database'

/** A mark not saved for this long is deleted. */
const MARK_KEPT_MS = daysToMs(7)

/**
 * A session starts: what the owner did until now is in the status it is given, so it is told of what comes after.
 *
 * @param now - Milliseconds since 1970.
 */
export function markSessionToldUntilNow(mainCheckout: string, session: string, now = Date.now()): void {
  withDatabase(mainCheckout, (db) => {
    inWriteTransaction(db, () => {
      saveToldMarkAndForgetOld(db, { session, seq: lastEventSeq(db) }, now)
    })
  })
}

/**
 * The events the owner wrote since the session was last told, oldest first, and the session is told of them now. A
 * session with no mark (it started before marks were kept) is told nothing and gets one. A checkout with no
 * database has none.
 *
 * @param now - Milliseconds since 1970.
 */
export function takeOwnerEventsUntold(mainCheckout: string, session: string, now = Date.now()): WrittenEvent[] {
  if (!databaseExists(mainCheckout)) {
    return []
  }
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      const last = lastEventSeq(db)
      const mark = db.prepare('SELECT seq FROM told WHERE session = ?').get(session)
      const untold = typeof mark?.seq === 'number' ? selectOwnerEventsAfter(db, mark.seq) : []
      saveToldMarkAndForgetOld(db, { session, seq: last }, now)
      return untold
    })
  })
}

function saveToldMarkAndForgetOld(
  db: DatabaseSync,
  mark: { readonly session: string; readonly seq: number },
  now: number
): void {
  db.prepare(
    'INSERT INTO told (session, seq, at) VALUES (?, ?, ?) ON CONFLICT (session) DO UPDATE SET seq = excluded.seq, at = excluded.at'
  ).run(mark.session, mark.seq, now)
  db.prepare('DELETE FROM told WHERE at < ?').run(now - MARK_KEPT_MS)
}
