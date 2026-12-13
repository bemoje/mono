/**
 * The table `told`: what each session has been told of the owner's doings on the site, one row a session, holding the
 * last event (its `seq`) the session has been told of up to. Marks of sessions not heard from for a week are deleted
 * in the write that saves one.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { WorkEvent } from '../events/workEvent'
import { databaseExists } from './database'
import { inWriteTransaction } from './database'
import { withDatabase } from './database'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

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
export function takeOwnerEventsUntold(mainCheckout: string, session: string, now = Date.now()): WorkEvent[] {
  if (!databaseExists(mainCheckout)) {
    return []
  }
  return withDatabase(mainCheckout, (db) => {
    return inWriteTransaction(db, () => {
      const last = lastEventSeq(db)
      const mark = db.prepare('SELECT seq FROM told WHERE session = ?').get(session)
      const fresh =
        typeof mark?.seq === 'number'
          ? db
              .prepare(
                "SELECT body FROM events WHERE seq > ? AND json_extract(body, '$.by') = 'owner' ORDER BY seq"
              )
              .all(mark.seq)
          : []
      saveToldMarkAndForgetOld(db, { session, seq: last }, now)
      return fresh.map((row) => {
        return JSON.parse(String(row.body)) as WorkEvent
      })
    })
  })
}

function lastEventSeq(db: DatabaseSync): number {
  return Number(db.prepare('SELECT COALESCE(MAX(seq), 0) AS top FROM events').get()?.top ?? 0)
}

function saveToldMarkAndForgetOld(
  db: DatabaseSync,
  mark: { readonly session: string; readonly seq: number },
  now: number
): void {
  db.prepare(
    'INSERT INTO told (session, seq, at) VALUES (?, ?, ?) ON CONFLICT (session) DO UPDATE SET seq = excluded.seq, at = excluded.at'
  ).run(mark.session, mark.seq, now)
  db.prepare('DELETE FROM told WHERE at < ?').run(now - WEEK_MS)
}
