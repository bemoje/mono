import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { DATABASE_FILE } from '../database/database'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { AgentActivity } from '../agents/agentActivity'
import type { AgentStatus } from '../agents/agentStatus'
import { agentStateAt } from '../agents/agentStatus'
import { allAgentsOf } from '../agents/agentStatus'
import { readAllAgentActivity } from '../database/liveTable'
import { signsOfLifeIn } from '../agents/agentActivity'
import { stepDotOf } from '../agents/agentSteps'
import type { WorkOrTask } from '../works/workOrTask'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import { isGateRunning } from '../gates/gateRuns'
import { isProcessAlive } from '../gates/processAlive'
import { paperPathsOf } from '../works/papers'
import path from 'node:path'
import { located } from '../works/workDirectories'
import { tasksOf } from '../tasks/tasks'
import { waitingSpecPaths } from '../works/waitingSpecs'
import { worksOf } from '../works/works'
import { readEvents } from '../database/eventsTable'
import { readUnendedGateRuns } from '../database/gateRunsTable'
import { toError } from '@bemoje/fn/toError'
import { withoutLongClosed } from '../events/eventRetention'

const LOOK_EVERY_MS = 500

// Where git notes each move of a branch
const BRANCH_LOGS = '.git/logs/refs/heads'
// The files whose change changes what the site shows: the database with its
// write-ahead log, the laws, git's log of commits, of the local dev, and of the
// origin's as a push or a fetch moves it
const WATCHED_FILES = [
  DATABASE_FILE,
  `${DATABASE_FILE}-wal`,
  LAW_BOOK_FILE,
  LAWS_TEXT_FILE,
  '.git/logs/HEAD',
  '.git/packed-refs',
  `${BRANCH_LOGS}/dev`,
  '.git/logs/refs/remotes/origin/dev',
]

/** Listens for changes: calls `onChange` at each, and gives how to stop listening. */
export type ListenForChanges = (onChange: () => void) => () => void

/**
 * How to listen for changes of the main checkout, all listeners sharing one
 * watcher: it starts with the first listener and stops with the last, and tells
 * each listener of every change. A change is one of what the site shows: the
 * database of the work, the law book, a commit, also on the branch of an open work, a push or a fetch of dev, a paper
 * of a work or a task it shows, a spec that waits for its work, the gates running, so a gate whose process died is one
 * too, or which agents run and the dot of each step, which time alone turns; and whatever makes `otherMark` give another
 * text.
 *
 * Nothing tells a process that another wrote the database, so the files are
 * looked at a few times a second: each is stat'ed for when it was written and
 * its size, and each shown directory listed for its papers. The works and tasks
 * shown, and the gate runs not ended, are read again only when the database
 * changed. Whether a gate's process is alive, `isAlive` says.
 */
export function changeListenerOf(
  mainCheckout: string,
  isAlive: IsAlive = isProcessAlive,
  otherMark: () => string = () => {
    return ''
  }
): ListenForChanges {
  const listeners = new Set<() => void>()
  let stopWatching: (() => void) | undefined
  const tellAll = () => {
    for (const listener of listeners) {
      listener()
    }
  }
  return (onChange) => {
    listeners.add(onChange)
    stopWatching ??= watchForChanges(mainCheckout, { isAlive, otherMark }, tellAll)
    return () => {
      listeners.delete(onChange)
      if (listeners.size === 0) {
        stopWatching?.()
        stopWatching = undefined
      }
    }
  }
}

// Calls `onChange` each time the watched files, the papers of the shown works
// and tasks, or the gates running have changed, until the returned function is
// called
function watchForChanges(
  mainCheckout: string,
  { isAlive, otherMark }: { readonly isAlive: IsAlive; readonly otherMark: () => string },
  onChange: () => void
): () => void {
  // Looked at before what is read from them, so a write in between is a change
  const firstWatchedFiles = fingerprint(mainCheckout, WATCHED_FILES)
  let read = readIn(mainCheckout)
  const lookWith = (watchedFiles: string) => {
    const { shown, unended, agents, activity } = read
    return {
      watchedFiles,
      papers: fingerprint(mainCheckout, [...paperPathsOfShown(mainCheckout, shown), ...branchLogsOfOpen(shown)]),
      gates: runningSeqs(unended, isAlive),
      agents: turnsOf(agents, activity, Date.now()),
      other: otherMark(),
    }
  }
  let lastSeen = lookWith(firstWatchedFiles)
  const timer = setInterval(() => {
    const watchedFiles = fingerprint(mainCheckout, WATCHED_FILES)
    if (watchedFiles !== lastSeen.watchedFiles) {
      read = readIn(mainCheckout)
    }
    const seen = lookWith(watchedFiles)
    const isChanged =
      seen.watchedFiles !== lastSeen.watchedFiles ||
      seen.papers !== lastSeen.papers ||
      seen.gates !== lastSeen.gates ||
      seen.agents !== lastSeen.agents ||
      seen.other !== lastSeen.other
    if (isChanged) {
      lastSeen = seen
      onChange()
    }
  }, LOOK_EVERY_MS)
  return () => {
    clearInterval(timer)
  }
}

// What a look goes by, read again when the database changed, with no git: the
// works and tasks the site shows, open or closed this week, each with its
// directory where it is now, the gate runs not ended, and the agents with what
// each does
function readIn(mainCheckout: string) {
  const events = withoutLongClosed(readEvents(mainCheckout), Date.now())
  const activity = readAllAgentActivity(mainCheckout)
  return {
    shown: [...worksOf(events), ...tasksOf(events)].map((item) => {
      return located<WorkOrTask>(mainCheckout, item)
    }),
    unended: readUnendedGateRuns(mainCheckout),
    agents: allAgentsOf(events, signsOfLifeIn(activity)),
    activity,
  }
}

function branchLogsOfOpen(shown: readonly WorkOrTask[]): string[] {
  return shown.flatMap((item) => {
    return item.kind === 'work' && !item.closed ? [`${BRANCH_LOGS}/${item.handle}`] : []
  })
}

// Which agents run now and the dot of each one's step, as one text: one that
// falls silent leaves it
function turnsOf(
  agents: readonly AgentStatus[],
  activity: Readonly<Record<string, AgentActivity>>,
  now: number
): string {
  return agents
    .filter((agent) => {
      return agentStateAt(agent, now) === 'running'
    })
    .map((agent) => {
      const since = activity[agent.id]?.step?.since ?? agent.lastSignAt
      return `${agent.id}:${stepDotOf({ ageMs: now - Date.parse(since), isWaitOver: false }) ?? ''}`
    })
    .join(',')
}

// Which of the runs not ended are running now, as one text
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

// The paths of the papers of `shown` and of the specs that wait for a work;
// none when a directory cannot be listed,
// which the next look finds
function paperPathsOfShown(mainCheckout: string, shown: readonly WorkOrTask[]): string[] {
  try {
    const papers = shown.flatMap((item) => {
      return paperPathsOf(mainCheckout, item)
    })
    return [...papers, ...waitingSpecPaths(mainCheckout)]
  } catch (error) {
    if (isFileSystemError(error)) {
      return []
    }
    throw toError(error)
  }
}

// What the files of the main checkout look like now, as one text: another text
// means something changed
function fingerprint(mainCheckout: string, files: readonly string[]): string {
  return files
    .map((file) => {
      const stats = fs.statSync(path.join(mainCheckout, file), { throwIfNoEntry: false })
      return stats ? `${file}:${stats.mtimeMs}:${stats.size}` : `${file}:none`
    })
    .join('|')
}
