import type { GateRun } from './gateRuns'
import type { IsAlive } from './gateRuns'
import { GATE_RUN_MAX_MS } from './gateRuns'
import { STATE_DIRECTORY } from '../stateDirectory'
import fs from 'node:fs'
import { isFailedGate } from './gateRuns'
import { isGateRunning } from './gateRuns'
import { isSamePath } from '../isSamePath'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { toError } from '@bemoje/fn/toError'
import { unlessGone } from '../unlessGone'
import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'

/** Where the logs of the runs are, from the main checkout. */
export const GATE_LOGS_DIRECTORY = `${STATE_DIRECTORY}/gates`
const GATE_LOG_NAME_PATTERN = /^(\d+)-[a-z]+\.log$/
// The directory of the logs is in the repo of the papers, whose backup is not
// to hold them
const IGNORE_ALL = '*\n'

/** Where the log of a run is, from the main checkout, `/` between directories. */
export function gateLogName(run: Pick<GateRun, 'gate' | 'startedAt'>): string {
  return `${GATE_LOGS_DIRECTORY}/${Date.parse(run.startedAt)}-${run.gate}.log`
}

/** The log a gate writes as it runs. Once closed or deleted, what is written is dropped. */
export type GateLog = {
  /** Absolute; none when the run has no log. */
  readonly path?: string
  readonly write: (line: string) => void
  readonly close: () => void
  readonly delete: () => void
}

/** The log of a run that has none. */
export const NO_GATE_LOG: Readonly<GateLog> = { write: () => {}, close: () => {}, delete: () => {} }

/** Makes the log of a run. A log that cannot be made or written is said by `warn`, once, and the run goes on. */
export function openGateLog(
  mainCheckout: string,
  run: Pick<GateRun, 'gate' | 'startedAt'>,
  warn: (text: string) => void
): GateLog {
  const name = gateLogName(run)
  let descriptor: number | undefined
  const sayFailure = (error: unknown) => {
    warn(`The run of ${run.gate} has no log: ${toError(error).message}`)
  }
  try {
    descriptor = createLogFile(mainCheckout, name)
  } catch (error) {
    sayFailure(error)
    return NO_GATE_LOG
  }
  const close = () => {
    if (descriptor !== undefined) {
      fs.closeSync(descriptor)
      descriptor = undefined
    }
  }
  return {
    path: resolveWritable(mainCheckout, name),
    write: (line) => {
      if (descriptor === undefined) {
        return
      }
      try {
        fs.writeSync(descriptor, `${line}\n`)
      } catch (error) {
        sayFailure(error)
        close()
      }
    },
    close,
    delete: () => {
      close()
      deleteGateLog(mainCheckout, name, warn)
    },
  }
}

function createLogFile(mainCheckout: string, name: string): number {
  const directory = resolveWritable(mainCheckout, GATE_LOGS_DIRECTORY)
  fs.mkdirSync(directory, { recursive: true })
  const ignore = resolveWritable(mainCheckout, `${GATE_LOGS_DIRECTORY}/${WORK_APP_PATHS.gitignore}`)
  fs.writeFileSync(ignore, IGNORE_ALL)
  const file = resolveWritable(mainCheckout, name)
  return fs.openSync(file, 'wx')
}

function deleteGateLog(mainCheckout: string, name: string, warn: (text: string) => void): void {
  try {
    const file = resolveRemovable(mainCheckout, name)
    fs.rmSync(file, { force: true })
  } catch (error) {
    warn(`${name} is not deleted: ${toError(error).message}`)
  }
}

/**
 * Deletes the logs of the runs whose log is not kept, and each log of no run that started too long ago to be of one that
 * goes on: that of a run that died, or of one no code deleted.
 */
export function deleteLeftGateLogs(
  mainCheckout: string,
  runs: { readonly logLeft: readonly GateRun[]; readonly kept: readonly GateRun[] },
  how: { readonly now: number; readonly warn: (text: string) => void }
): void {
  const kept = new Set(runs.kept.map(gateLogName))
  const old = logNamesIn(mainCheckout, how.warn).filter(({ name, startedAt }) => {
    return !kept.has(name) && how.now - startedAt >= GATE_RUN_MAX_MS
  })
  const left = new Set([
    ...runs.logLeft.map(gateLogName),
    ...old.map(({ name }) => {
      return name
    }),
  ])
  for (const name of left) {
    deleteGateLog(mainCheckout, name, how.warn)
  }
}

function logNamesIn(mainCheckout: string, warn: (text: string) => void): { name: string; startedAt: number }[] {
  return logFilesIn(mainCheckout, warn).flatMap((file) => {
    const startedAt = GATE_LOG_NAME_PATTERN.exec(file)?.[1]
    return startedAt ? [{ name: `${GATE_LOGS_DIRECTORY}/${file}`, startedAt: Number(startedAt) }] : []
  })
}

// None when the directory cannot be read: what it holds is left
function logFilesIn(mainCheckout: string, warn: (text: string) => void): string[] {
  try {
    const directory = resolveWritable(mainCheckout, GATE_LOGS_DIRECTORY)
    const files = unlessGone(() => {
      return fs.readdirSync(directory)
    })
    return files ?? []
  } catch (error) {
    warn(`The left gate logs are not deleted: ${toError(error).message}`)
    return []
  }
}

/** The run started last of those going on whose log is there, of one branch when it is named. */
export function newestRunningGate(
  mainCheckout: string,
  runs: readonly GateRun[],
  at: { readonly now: number; readonly isAlive: IsAlive; readonly branch?: string }
): GateRun | undefined {
  return runs
    .filter((run) => {
      const isAsked = at.branch === undefined || run.branch === at.branch
      return isAsked && isGateRunning(run, at.now, at.isAlive) && hasGateLog(mainCheckout, run)
    })
    .toSorted((one, other) => {
      return one.startedAt.localeCompare(other.startedAt)
    })
    .at(-1)
}

/** The run that failed last of those whose log is kept, of one checkout when it is named. */
export function newestFailedGate(
  mainCheckout: string,
  runs: readonly GateRun[],
  checkout?: string
): GateRun | undefined {
  return runs
    .filter((run) => {
      const isAsked = checkout === undefined || isSamePath(run.checkout, checkout)
      return isAsked && isFailedGate(run) && hasGateLog(mainCheckout, run)
    })
    .toSorted((one, other) => {
      return one.endedAt!.localeCompare(other.endedAt!)
    })
    .at(-1)
}

/** Whether the log of a run is there. */
export function hasGateLog(mainCheckout: string, run: GateRun): boolean {
  return fs.existsSync(resolveWritable(mainCheckout, gateLogName(run)))
}
