import type { Gate } from '../events/writtenEvent'
import type { GateLog } from '../gates/gateLogs'
import type { GateOutput } from '../gates/gateOutput'
import type { GateRun } from '../gates/gateRuns'
import type { IsAlive } from '../gates/gateRuns'
import type { RunGit } from '../git/runGit'
import type { ScriptEnd } from '../gates/watchScript'
import type { ScriptOutcome } from '../gates/watchScript'
import type { Screen } from '../gates/gateOutput'
import type { StartedScript } from '../gates/watchScript'
import { GATES } from '../events/writtenEvent'
import { NO_GATE_LOG } from '../gates/gateLogs'
import { STEP_MARKS_VARIABLE } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { WORK_APP_DIRECTORIES } from '@bemoje/devkit/src/repo/config/WORK_APP_DIRECTORIES'
import { deleteLeftGateLogs } from '../gates/gateLogs'
import { findMainCheckout } from '../git/mainCheckout'
import { gateOutputOf } from '../gates/gateOutput'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { initColorSettings } from '@bemoje/node/initColorSettings'
import { isProcessAlive } from '../gates/processAlive'
import { openGateLog } from '../gates/gateLogs'
import os from 'node:os'
import path from 'node:path'
import { readGateRuns } from '../database/gateRunsTable'
import { readStepMark } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { runBashCommand } from '@bemoje/run/runBashCommand'
import { runGit } from '../git/runGit'
import { saveGateEnd } from '../database/gateRunsTable'
import { saveGateStartAndPrune } from '../database/gateRunsTable'
import { stepLimitOf } from '../gates/stepLimit'
import { toError } from '@bemoje/fn/toError'
import { watchScript } from '../gates/watchScript'
import { writeWorkingTree } from '../git/workingTree'

/** What a script is started with besides its flags and its directory. */
export type ScriptStart = {
  /** Added to the environment. */
  readonly env: NodeJS.ProcessEnv
  /** Told each line the script prints, on stdout or stderr, in the order printed. */
  readonly onLine: (line: string) => void
  /** Told how the script's own process exited, which may be before its output ends. */
  readonly onExit: (end: ScriptEnd) => void
}

/** Calls `onSignal` at each signal that stops a gate, until the returned function is called. */
export type ListenForStops = (onSignal: (signal: NodeJS.Signals) => void) => () => void

/** What a gate run starts, asks, prints and records with: the defaults are the real ones. */
export type GateHow = {
  readonly run: RunGit
  /** Starts the script in `cwd`, its stdin closed. */
  readonly start: (script: string, flags: readonly string[], cwd: string, how: ScriptStart) => StartedScript
  readonly isAlive: IsAlive
  /** The tree of a checkout as it is now. */
  readonly treeOf: (checkout: string) => string
  readonly listen: ListenForStops
  /** Milliseconds since 1970. */
  readonly now: () => number
  readonly warn: (text: string) => void
  readonly screen: Screen
}

// Ctrl+C, a kill and a closed terminal
const STOP_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const
const FAILED_EXIT_CODE = 1
const USAGE_EXIT_CODE = 2
const SIGNAL_EXIT_CODE_BASE = 128
const GATE_USAGE = `usage: yarn work gate <${GATES.join(' | ')}> [--debug]`
const MAY_BE_ALIVE = 'Something the gate started may still be alive: it did not end when stopped.'

/**
 * Runs the script of the gate named `word` in the checkout with `flags`, prints what it says, writes all of it to a log
 * under the main checkout, and records in the database there that the gate runs and how it ended. A step that runs
 * longer than it may, and a signal that stops the gate, stop the script with every process it started; a script that
 * does not end then is let go, and it is said that something may still be alive. A run that cannot be recorded or logged
 * still runs. The gate scripts of the root package run through this.
 *
 * Gives the exit code to end with: the script's, 1 for a step past its limit, or as a shell gives it for a signal (130
 * for SIGINT); 2 for a word that is no gate.
 */
export async function runGate(word: string, flags: readonly string[], how: GateHow = REAL_HOW): Promise<number> {
  const gate = GATES.find((one) => {
    return one === word
  })
  if (!gate) {
    how.warn(GATE_USAGE)
    return USAGE_EXIT_CODE
  }
  const where = whereGateRuns(gate, how)
  const record = recordStart(gate, where, how)
  try {
    return await runRecorded({ gate, flags, checkout: where.checkout, record }, how)
  } catch (error) {
    record.saveEnd({ exitCode: FAILED_EXIT_CODE })
    record.log.write(toError(error).message)
    record.log.close()
    throw toError(error)
  }
}

type SaveEnd = (end: { readonly exitCode?: number }) => void

type GateRecord = { readonly saveEnd: SaveEnd; readonly log: GateLog }

type GateWhere = {
  // The root of the checkout it runs in
  readonly checkout: string
  // None when git cannot say: then the run is not recorded and has no log
  readonly mainCheckout?: string
  readonly branch?: string
}

type RecordedRun = {
  readonly gate: Gate
  readonly flags: readonly string[]
  readonly checkout: string
  readonly record: GateRecord
}

// The working directory stands for the checkout when git cannot say
function whereGateRuns(gate: Gate, how: GateHow): GateWhere {
  const cwd = process.cwd()
  const where = recordedOrWarned(gate, how, () => {
    const checkout = how.run(['rev-parse', '--show-toplevel'], cwd).trim()
    const branch = how.run(['branch', '--show-current'], cwd).trim()
    return { checkout, mainCheckout: findMainCheckout(cwd, how.run), ...(branch ? { branch } : {}) }
  })
  return where ?? { checkout: cwd }
}

function recordStart(gate: Gate, where: GateWhere, how: GateHow): GateRecord {
  const { mainCheckout, checkout, branch } = where
  if (mainCheckout === undefined) {
    return { saveEnd: () => {}, log: NO_GATE_LOG }
  }
  const startedAt = new Date(how.now()).toISOString()
  const start = { gate, checkout, pid: process.pid, startedAt, ...(branch ? { branch } : {}) }
  const logLeft: GateRun[] = []
  const seq = recordedOrWarned(gate, how, () => {
    return saveGateStartAndPrune(mainCheckout, start, how.isAlive, (run) => {
      logLeft.push(run)
    })
  })
  recordedOrWarned(gate, how, () => {
    const kept = readGateRuns(mainCheckout)
    deleteLeftGateLogs(mainCheckout, { logLeft, kept }, { now: how.now(), warn: how.warn })
  })
  return {
    saveEnd: saveEndOnce(gate, { mainCheckout, checkout, seq }, how),
    log: openGateLog(mainCheckout, start, how.warn),
  }
}

// Gives how to save the end, once: an exit code, or none when it was stopped
function saveEndOnce(
  gate: Gate,
  saved: { readonly mainCheckout: string; readonly checkout: string; readonly seq: number | undefined },
  how: GateHow
): SaveEnd {
  const { mainCheckout, checkout, seq } = saved
  let isSaved = false
  return (end) => {
    if (seq === undefined || isSaved) {
      return
    }
    isSaved = true
    // A stopped run asks git nothing: its process may be ended at once
    const tree = end.exitCode === undefined ? undefined : treeOrWarned(gate, checkout, how)
    recordedOrWarned(gate, how, () => {
      saveGateEnd(mainCheckout, seq, {
        endedAt: new Date(how.now()).toISOString(),
        ...end,
        ...(tree ? { tree } : {}),
      })
    })
  }
}

function treeOrWarned(gate: Gate, checkout: string, how: GateHow): string | undefined {
  try {
    return how.treeOf(checkout)
  } catch (error) {
    how.warn(`The tree of the run of ${gate} is not known: ${toError(error).message}`)
    return undefined
  }
}

async function runRecorded(run: RecordedRun, how: GateHow): Promise<number> {
  const { gate, record } = run
  const isInFull = how.screen.isTerminal || run.flags.includes('--debug')
  const output = gateOutputOf({ gate, screen: how.screen, isInFull, log: record.log.write })
  const { end, isLetGo, stoppedBy, exceeded } = await runScript(run, output, how)
  const leftAlive = isLetGo ? MAY_BE_ALIVE : undefined
  const exitCode = exceeded ? FAILED_EXIT_CODE : exitCodeOf(end)
  const isStopped = stoppedBy !== undefined || (end.signal !== undefined && !exceeded)
  if (isStopped || exitCode === 0) {
    if (leftAlive) {
      how.warn(leftAlive)
    }
    record.saveEnd(isStopped ? {} : { exitCode })
    record.log.delete()
  } else {
    const why = [exceeded, leftAlive].filter(Boolean).join('\n')
    output.failed({
      ...(why ? { why } : {}),
      ...(record.log.path ? { log: record.log.path } : {}),
    })
    record.saveEnd({ exitCode })
    record.log.close()
  }
  return stoppedBy ? exitCodeOfSignal(stoppedBy) : exitCode
}

// Runs the script to its end, or lets it go. A stop signal saves the run as
// stopped at once, as this process may be ended before the script is
async function runScript(
  { gate, flags, checkout, record }: RecordedRun,
  output: GateOutput,
  how: GateHow
): Promise<ScriptOutcome & { stoppedBy?: NodeJS.Signals; exceeded?: string }> {
  let stoppedBy: NodeJS.Signals | undefined
  let exceeded: string | undefined
  const limit = stepLimitOf((why) => {
    exceeded = why
    watch.stop()
  })
  const onLine = (line: string) => {
    const { printed, mark } = readStepMark(line)
    if (printed || !mark) {
      output.printed(printed)
    }
    if (mark) {
      limit.follow(mark)
      output.marked(mark)
    }
  }
  initColorSettings()
  const script = how.start(path.join(checkout, WORK_APP_DIRECTORIES.scripts, `${gate}.sh`), flags, checkout, {
    env: { ...getColorEnv(), [STEP_MARKS_VARIABLE]: '1' },
    onLine,
    onExit: (end) => {
      watch.exited(end)
    },
  })
  const watch = watchScript(script, how.warn)
  const stopListening = how.listen((signal) => {
    stoppedBy ??= signal
    record.saveEnd({})
    record.log.delete()
    watch.stop()
  })
  try {
    const outcome = await watch.outcome
    return { ...outcome, ...(stoppedBy ? { stoppedBy } : {}), ...(exceeded ? { exceeded } : {}) }
  } finally {
    stopListening()
    limit.stop()
  }
}

// None when it throws: the gate runs whether or not it is recorded
function recordedOrWarned<T>(gate: Gate, how: GateHow, record: () => T): T | undefined {
  try {
    return record()
  } catch (error) {
    // Any failure: git, the database busy past its timeout, the directory;
    // none of them is the gate's
    how.warn(`The run of ${gate} is not recorded: ${toError(error).message}`)
    return undefined
  }
}

function exitCodeOf(end: ScriptEnd): number {
  if (end.exitCode !== undefined) {
    return end.exitCode
  }
  return end.signal ? exitCodeOfSignal(end.signal) : FAILED_EXIT_CODE
}

function exitCodeOfSignal(signal: NodeJS.Signals): number {
  return SIGNAL_EXIT_CODE_BASE + os.constants.signals[signal]
}

// Its stderr goes into its stdout, so that what it prints keeps its order.
// Stopping it ends its whole process tree
function startScript(
  script: string,
  flags: readonly string[],
  cwd: string,
  { env, onLine, onExit }: ScriptStart
): StartedScript {
  const child = runBashCommand('exec bash "$@" 2>&1', [script.replaceAll('\\', '/'), ...flags], {
    cwd,
    env,
    onLine,
    buffer: false,
    ctrlC: 'parent',
    reject: false,
  })
  const spawned = child.nodeChildProcess
  spawned.once('exit', (exitCode, signal) => {
    onExit(scriptEndOf(exitCode ?? undefined, signal ?? undefined))
  })
  return {
    ended: child.then((result) => {
      const { exitCode, signal } = result
      if (exitCode === undefined && !signal) {
        throw toError(result)
      }
      return scriptEndOf(exitCode, signal)
    }),
    stop: () => {
      child.kill('SIGKILL')
    },
    letGo: () => {
      spawned.stdout?.destroy()
      spawned.stderr?.destroy()
      spawned.unref()
    },
  }
}

function scriptEndOf(exitCode: number | undefined, signal: NodeJS.Signals | undefined): ScriptEnd {
  return { ...(exitCode === undefined ? {} : { exitCode }), ...(signal ? { signal } : {}) }
}

function listenForStops(onSignal: (signal: NodeJS.Signals) => void): () => void {
  for (const signal of STOP_SIGNALS) {
    process.on(signal, onSignal)
  }
  return () => {
    for (const signal of STOP_SIGNALS) {
      process.off(signal, onSignal)
    }
  }
}

const REAL_HOW: Readonly<GateHow> = {
  run: runGit,
  start: startScript,
  isAlive: isProcessAlive,
  treeOf: (checkout) => {
    return writeWorkingTree(checkout)
  },
  listen: listenForStops,
  now: Date.now,
  warn: (text) => {
    console.error(text)
  },
  screen: {
    isTerminal: process.stdout.isTTY === true,
    write: (text) => {
      process.stdout.write(text)
    },
  },
}
