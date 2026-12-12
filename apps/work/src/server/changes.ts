import { LAWS_FILE } from '../laws/lawSections'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { WORK_DB } from '../events/workDb'
/**
 * When what the site shows has changed (README, "The site"): the database of the work, the law book, or a commit.
 * Nothing tells a process that another wrote the database, so the server looks at the files a few times a second:
 * when one was written since, or has another size, the site asks for its rows again.
 */
import fs from 'node:fs'
import path from 'node:path'

const LOOK_EVERY_MS = 500

/** The files whose change changes what the site shows: the database with its write-ahead log, the laws, git's log of commits. */
const WATCHED = [WORK_DB, `${WORK_DB}-wal`, LAW_BOOK_FILE, LAWS_FILE, '.git/logs/HEAD']

/** What the watched files of the main checkout look like now, as one text: another text means something changed. */
export function fingerprint(main: string): string {
  return WATCHED.map((file) => {
    const stats = fs.statSync(path.join(main, file), { throwIfNoEntry: false })
    return stats ? `${stats.mtimeMs}:${stats.size}` : 'none'
  }).join('|')
}

/** Calls `onChange` each time the watched files have changed, until the returned function is called. */
export function watchForChanges(main: string, onChange: () => void): () => void {
  let before = fingerprint(main)
  const timer = setInterval(() => {
    const now = fingerprint(main)
    if (now !== before) {
      before = now
      onChange()
    }
  }, LOOK_EVERY_MS)
  return () => {
    clearInterval(timer)
  }
}
