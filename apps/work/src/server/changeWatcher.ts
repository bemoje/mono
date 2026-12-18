/**
 * When what the site shows has changed: the database of the work, the law book, a commit, or a paper of a work it
 * shows. Nothing tells a process that another wrote the database, so the server looks at the files a few times a
 * second: when one was written since, has another size, or a paper was added or removed, the site asks for its rows
 * again. The works shown are read again only when the database changed: a look is a stat of each file, and a listing
 * of each shown work's folder.
 */
import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { DATABASE_FILE } from '../database/database'
import type { Work } from '../works/works'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { paperPathsOf } from '../works/papers'
import path from 'node:path'
import { locatedWork } from '../works/workFolders'
import { worksOf } from '../works/works'
import { readEvents } from '../database/eventsTable'
import { toError } from '@bemoje/object/toError'
import { withoutLongClosed } from '../events/eventRetention'

const LOOK_EVERY_MS = 500

/** The name of a gate's log: `gate-<role>.log`. */
const GATE_LOG_NAME_PATTERN = /^gate-.*\.log$/

/** The files whose change changes what the site shows: the database with its write-ahead log, the laws, git's log of commits. */
const WATCHED_FILES = [DATABASE_FILE, `${DATABASE_FILE}-wal`, LAW_BOOK_FILE, LAWS_TEXT_FILE, '.git/logs/HEAD']

/** Listens for changes: calls `onChange` at each, and gives how to stop listening. */
export type ListenForChanges = (onChange: () => void) => () => void

/**
 * How to listen for changes of the main checkout, all listeners sharing one watcher: it starts with the first
 * listener and stops with the last, and tells each listener of every change.
 */
export function changeListenerOf(mainCheckout: string): ListenForChanges {
  const listeners = new Set<() => void>()
  let stopWatching: (() => void) | undefined
  const tellAll = () => {
    for (const listener of listeners) {
      listener()
    }
  }
  return (onChange) => {
    listeners.add(onChange)
    stopWatching ??= watchForChanges(mainCheckout, tellAll)
    return () => {
      listeners.delete(onChange)
      if (listeners.size === 0) {
        stopWatching?.()
        stopWatching = undefined
      }
    }
  }
}

/** Calls `onChange` each time the watched files or the papers of the shown works have changed, until the returned function is called. */
function watchForChanges(mainCheckout: string, onChange: () => void): () => void {
  let works = worksShown(mainCheckout)
  let lastSeen = {
    watchedFiles: fingerprint(mainCheckout, WATCHED_FILES),
    papers: fingerprint(mainCheckout, paperPathsOfWorks(mainCheckout, works)),
  }
  const timer = setInterval(() => {
    const watchedFiles = fingerprint(mainCheckout, WATCHED_FILES)
    if (watchedFiles !== lastSeen.watchedFiles) {
      works = worksShown(mainCheckout)
    }
    const seen = { watchedFiles, papers: fingerprint(mainCheckout, paperPathsOfWorks(mainCheckout, works)) }
    if (seen.watchedFiles !== lastSeen.watchedFiles || seen.papers !== lastSeen.papers) {
      lastSeen = seen
      onChange()
    }
  }, LOOK_EVERY_MS)
  return () => {
    clearInterval(timer)
  }
}

/** The works the site shows, open or closed this week, each with its folder where it is now: found with no git, as often as the database changes. */
function worksShown(mainCheckout: string): Work[] {
  return worksOf(withoutLongClosed(readEvents(mainCheckout), Date.now())).map((work) => {
    return locatedWork(mainCheckout, work)
  })
}

/** The paths of the papers of `works`; none when a folder cannot be listed (one moved while it was), which the next look finds. */
function paperPathsOfWorks(mainCheckout: string, works: readonly Work[]): string[] {
  try {
    return works.flatMap((work) => {
      return paperPathsOf(mainCheckout, work)
    })
  } catch (error) {
    if (isFileSystemError(error)) {
      return []
    }
    throw toError(error)
  }
}

/** What the files of the main checkout look like now, as one text: another text means something changed. */
function fingerprint(mainCheckout: string, files: readonly string[]): string {
  return files
    .map((file) => {
      if (isGateLog(file)) {
        return file
      }
      const stats = fs.statSync(path.join(mainCheckout, file), { throwIfNoEntry: false })
      return stats ? `${file}:${stats.mtimeMs}:${stats.size}` : `${file}:none`
    })
    .join('|')
}

/**
 * Whether a file is a gate's log, `gate-<role>.log` in a work's folder: written many times a second while a gate runs,
 * and not shown live, so only its coming and going counts as a change.
 */
function isGateLog(file: string): boolean {
  return GATE_LOG_NAME_PATTERN.test(path.basename(file))
}
