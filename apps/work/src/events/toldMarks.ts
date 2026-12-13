/**
 * What each session has been told of the owner's doings on the site: the table `told`, one row a session, holding the
 * last event (its `seq`) the session has been told of up to. Marks of sessions not heard from for a week are removed
 * in the write that sets one.
 */
import type { DatabaseSync } from 'node:sqlite'
import type { WorkEvent } from './workEvents'
import { hasWorkDb } from './workDb'
import { inWriteTransaction } from './workDb'
import { withWorkDb } from './workDb'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function topSeq(db: DatabaseSync): number {
  return Number(db.prepare('SELECT COALESCE(MAX(seq), 0) AS top FROM events').get()?.top ?? 0)
}

function setMark(db: DatabaseSync, session: string, seq: number, now: number): void {
  db.prepare(
    'INSERT INTO told (session, seq, at) VALUES (?, ?, ?) ON CONFLICT (session) DO UPDATE SET seq = excluded.seq, at = excluded.at'
  ).run(session, seq, now)
  db.prepare('DELETE FROM told WHERE at < ?').run(now - WEEK_MS)
}

/** A session starts: what the owner did until now is in the status it is given, so it is told of what comes after. */
export function markSessionStart(main: string, session: string, now = Date.now()): void {
  withWorkDb(main, (db) => {
    inWriteTransaction(db, () => {
      setMark(db, session, topSeq(db), now)
    })
  })
}

/**
 * The events the owner wrote since the session was last told, oldest first, and the session is told of them now. A
 * session with no mark (it started before marks were kept) is told nothing and gets one. A checkout with no
 * database has none.
 */
export function takeOwnerEvents(main: string, session: string, now = Date.now()): WorkEvent[] {
  if (!hasWorkDb(main)) {
    return []
  }
  return withWorkDb(main, (db) => {
    return inWriteTransaction(db, () => {
      const top = topSeq(db)
      const mark = db.prepare('SELECT seq FROM told WHERE session = ?').get(session)
      const fresh =
        typeof mark?.seq === 'number'
          ? db
              .prepare(
                "SELECT body FROM events WHERE seq > ? AND json_extract(body, '$.by') = 'owner' ORDER BY seq"
              )
              .all(mark.seq)
          : []
      setMark(db, session, top, now)
      return fresh.map((row) => {
        return JSON.parse(String(row.body)) as WorkEvent
      })
    })
  })
}
