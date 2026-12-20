/**
 * When what the site shows has changed: the database of the work, the law book, a commit, or a paper of a work or a task it
 * shows. Nothing tells a process that another wrote the database, so the server looks at the files a few times a
 * second: when one was written since, has another size, or a paper was added or removed, the site asks for its rows
 * again. The works and tasks shown, and the gate runs not ended, are read again only when the database changed: a look is a
 * stat of each file, a listing of each shown folder, and whether the process of each run not ended is alive, so a gate
 * whose process died is a change too.
 */
import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { DATABASE_FILE } from '../database/database'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { WorkOrTask } from '../works/workOrTask'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { isGateRunning } from '../gates/gateRuns'
import { isProcessAlive } from '../gates/processAlive'
import { paperPathsOf } from '../works/papers'
import path from 'node:path'
import { locatedTask } from '../works/workFolders'
import { locatedWork } from '../works/workFolders'
import { tasksOf } from '../tasks/tasks'
import { worksOf } from '../works/works'
import { readEvents } from '../database/eventsTable'
import { readUnendedGateRuns } from '../database/gateRunsTable'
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
 * listener and stops with the last, and tells each listener of every change. Whether a gate's process is alive, by
 * `isAlive`.
 */
export function changeListenerOf(mainCheckout: string, isAlive: IsAlive = isProcessAlive): ListenForChanges {
  const listeners = new Set<() => void>()
  let stopWatching: (() => void) | undefined
  const tellAll = () => {
    for (const listener of listeners) {
      listener()
    }
  }
  return (onChange) => {
    listeners.add(onChange)
    stopWatching ??= watchForChanges(mainCheckout, isAlive, tellAll)
    return () => {
      listeners.delete(onChange)
      if (listeners.size === 0) {
        stopWatching?.()
        stopWatching = undefined
      }
    }
  }
}

/**
 * Calls `onChange` each time the watched files, the papers of the shown works and tasks, or the gates running have
 * changed, until the returned function is called.
 */
function watchForChanges(mainCheckout: string, isAlive: IsAlive, onChange: () => void): () => void {
  let shown = shownIn(mainCheckout)
  let unended = readUnendedGateRuns(mainCheckout)
  const lookWith = (watchedFiles: string) => {
    return {
      watchedFiles,
      papers: fingerprint(mainCheckout, paperPathsOfShown(mainCheckout, shown)),
      gates: runningSeqs(unended, isAlive),
    }
  }
  let lastSeen = lookWith(fingerprint(mainCheckout, WATCHED_FILES))
  const timer = setInterval(() => {
    const watchedFiles = fingerprint(mainCheckout, WATCHED_FILES)
    if (watchedFiles !== lastSeen.watchedFiles) {
      shown = shownIn(mainCheckout)
      unended = readUnendedGateRuns(mainCheckout)
    }
    const seen = lookWith(watchedFiles)
    const isChanged =
      seen.watchedFiles !== lastSeen.watchedFiles ||
      seen.papers !== lastSeen.papers ||
      seen.gates !== lastSeen.gates
    if (isChanged) {
      lastSeen = seen
      onChange()
    }
  }, LOOK_EVERY_MS)
  return () => {
    clearInterval(timer)
  }
}

/** The works and tasks the site shows, open or closed this week, each with its folder where it is now: found with no git, as often as the database changes. */
function shownIn(mainCheckout: string): WorkOrTask[] {
  const events = withoutLongClosed(readEvents(mainCheckout), Date.now())
  return [
    ...worksOf(events).map((work) => {
      return locatedWork(mainCheckout, work)
    }),
    ...tasksOf(events).map((task) => {
      return locatedTask(mainCheckout, task)
    }),
  ]
}

/** Which of the runs not ended are running now, as one text. */
function runningSeqs(unended: readonly GateRun[], isAlive: IsAlive): string {
  return unended
    .filter((run) => {
      return isGateRunning(run, Date.now(), isAlive)
    })
    .map((run) => {
      return run.seq
    })
    .join(',')
}

/** The paths of the papers of `shown`; none when a folder cannot be listed (one moved while it was), which the next look finds. */
function paperPathsOfShown(mainCheckout: string, shown: readonly WorkOrTask[]): string[] {
  try {
    return shown.flatMap((item) => {
      return paperPathsOf(mainCheckout, item)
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
 * Whether a file is a gate's log, `gate-<role>.log` in a work's or a task's folder: written many times a second while a gate runs,
 * and not shown live, so only its coming and going counts as a change.
 */
function isGateLog(file: string): boolean {
  return GATE_LOG_NAME_PATTERN.test(path.basename(file))
}
