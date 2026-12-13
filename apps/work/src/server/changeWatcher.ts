/**
 * When what the site shows has changed: the database of the work, the law book, a commit, or a paper of a piece it
 * shows. Nothing tells a process that another wrote the database, so the server looks at the files a few times a
 * second: when one was written since, has another size, or a paper was added or removed, the site asks for its rows
 * again. The pieces shown are read again only when the database changed: a look is a stat of each file, and a listing
 * of each shown piece's folder.
 */
import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { WORK_DATABASE_FILE } from '../database/database'
import type { WorkPiece } from '../pieces/pieces'
import fs from 'node:fs'
import { paperPathsOf } from '../pieces/papers'
import path from 'node:path'
import { locatedPiece } from '../pieces/pieceFolders'
import { piecesOf } from '../pieces/pieces'
import { readEvents } from '../database/eventsTable'
import { toError } from '@bemoje/object/toError'
import { withoutLongClosed } from '../events/eventRetention'

const LOOK_EVERY_MS = 500

/** The name of a gate's log: `gate-<role>.log`. */
const GATE_LOG = /^gate-.*\.log$/

/** The files whose change changes what the site shows: the database with its write-ahead log, the laws, git's log of commits. */
const WATCHED_FILES = [
  WORK_DATABASE_FILE,
  `${WORK_DATABASE_FILE}-wal`,
  LAW_BOOK_FILE,
  LAWS_TEXT_FILE,
  '.git/logs/HEAD',
]

/**
 * One watcher for every open stream of a server: it starts with the first listener and stops with the last, and tells
 * each listener of every change. Gives `listen`, which returns how to stop listening.
 */
export function sharedChangeWatch(mainCheckout: string): (onChange: () => void) => () => void {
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

/** Calls `onChange` each time the watched files or the papers of the shown pieces have changed, until the returned function is called. */
function watchForChanges(mainCheckout: string, onChange: () => void): () => void {
  let pieces = piecesShown(mainCheckout)
  let before = {
    base: fingerprint(mainCheckout, WATCHED_FILES),
    papers: fingerprint(mainCheckout, paperPathsOfPieces(mainCheckout, pieces)),
  }
  const timer = setInterval(() => {
    const base = fingerprint(mainCheckout, WATCHED_FILES)
    if (base !== before.base) {
      pieces = piecesShown(mainCheckout)
    }
    const after = { base, papers: fingerprint(mainCheckout, paperPathsOfPieces(mainCheckout, pieces)) }
    if (after.base !== before.base || after.papers !== before.papers) {
      before = after
      onChange()
    }
  }, LOOK_EVERY_MS)
  return () => {
    clearInterval(timer)
  }
}

/** The pieces the site shows, open or closed this week, each with its folder where it is now. */
function piecesShown(mainCheckout: string): WorkPiece[] {
  return piecesOf(withoutLongClosed(readEvents(mainCheckout), Date.now())).map((piece) => {
    return locatedPiece(mainCheckout, piece)
  })
}

/** The paths of the papers of `pieces`; none of a folder moved while it is listed, which the next look finds. */
function paperPathsOfPieces(mainCheckout: string, pieces: readonly WorkPiece[]): string[] {
  try {
    return pieces.flatMap((piece) => {
      return paperPathsOf(mainCheckout, piece)
    })
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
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
 * Whether a file is a gate's log, `gate-<role>.log` in a piece's folder: written many times a second while a gate runs,
 * and not shown live, so only its coming and going counts as a change.
 */
function isGateLog(file: string): boolean {
  return GATE_LOG.test(path.basename(file))
}
