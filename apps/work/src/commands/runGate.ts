/**
 * `yarn work gate <gate> [flags...]`, which the scripts `precommit`, `prepush` and `prepublish` of the root
 * package.json are: runs `scripts/<gate>.sh` of the checkout with the flags, its output and its exit code, and records
 * in the database of the main checkout that the gate runs and how it ended (../database/gateRunsTable.ts). A run that
 * cannot be recorded still runs.
 */
import type { Gate } from '../events/writtenEvent'
import type { IsAlive } from '../gates/gateRuns'
import type { RunGit } from '../git/runGit'
import { GATES } from '../events/writtenEvent'
import { findMainCheckout } from '../git/mainCheckout'
import { isProcessAlive } from '../gates/processAlive'
import os from 'node:os'
import path from 'node:path'
import { runFile } from '@bemoje/run/runFile'
import { runGit } from '../git/runGit'
import { saveGateEnd } from '../database/gateRunsTable'
import { saveGateStartAndPrune } from '../database/gateRunsTable'
import { toError } from '@bemoje/object/toError'

/** How a script ended: by its exit code, or by a signal. */
export type ScriptEnd = { readonly exitCode?: number; readonly signal?: NodeJS.Signals }

/** A script that runs: when it ends, and how to send it a signal. */
export type StartedScript = { readonly ended: Promise<ScriptEnd>; readonly stop: (signal: NodeJS.Signals) => void }

/** Calls `onSignal` at each signal that stops a gate, until the returned function is called. */
export type ListenForStops = (onSignal: (signal: NodeJS.Signals) => void) => () => void

/** What `runGate` starts, asks and records with: the defaults are the real ones. */
export type GateHow = {
  readonly run: RunGit
  /** Starts the script in `cwd`, its stdio this process's. */
  readonly start: (script: string, flags: readonly string[], cwd: string) => StartedScript
  readonly isAlive: IsAlive
  readonly listen: ListenForStops
  /** Milliseconds since 1970. */
  readonly now: () => number
  readonly warn: (text: string) => void
}

/** Ctrl+C, a kill and a closed terminal. */
const STOP_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const
const USAGE_EXIT_CODE = 2
const SIGNAL_EXIT_CODE_BASE = 128
const GATE_USAGE = `usage: yarn work gate <${GATES.join(' | ')}> [-q | --quiet] [--no-color] [--debug]`

/**
 * Runs the gate named `word` with `flags`, as the module's head says, and gives the exit code to end with: the
 * script's, or as a shell gives it for a signal (130 for SIGINT); 2 for a word that is no gate.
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
  const saveEnd = saveStart(gate, where, how)
  try {
    const end = await runScript(gate, { flags, checkout: where.checkout, saveEnd }, how)
    saveEnd(end.signal || end.exitCode === undefined ? {} : { exitCode: end.exitCode })
    return exitCodeOf(end)
  } catch (error) {
    saveEnd({ exitCode: 1 })
    throw toError(error)
  }
}

type SaveEnd = (end: { readonly exitCode?: number }) => void

type GateWhere = {
  /** The root of the checkout it runs in. */
  readonly checkout: string
  /** None when git cannot say: then it is not recorded. */
  readonly mainCheckout?: string
  readonly branch?: string
}

/** The checkout, its main checkout and its branch, as git says them; the working folder when git cannot say. */
function whereGateRuns(gate: Gate, how: GateHow): GateWhere {
  const cwd = process.cwd()
  const where = recordedOrWarned(gate, how, () => {
    const checkout = how.run(['rev-parse', '--show-toplevel'], cwd).trim()
    const branch = how.run(['branch', '--show-current'], cwd).trim()
    return { checkout, mainCheckout: findMainCheckout(cwd, how.run), ...(branch ? { branch } : {}) }
  })
  return where ?? { checkout: cwd }
}

/** Saves the start of the run and gives how to save its end, once: an exit code, or none when it was stopped. */
function saveStart(gate: Gate, where: GateWhere, how: GateHow): SaveEnd {
  const { mainCheckout, checkout, branch } = where
  if (mainCheckout === undefined) {
    return () => {}
  }
  const seq = recordedOrWarned(gate, how, () => {
    const start = { gate, checkout, pid: process.pid, startedAt: new Date(how.now()).toISOString() }
    return saveGateStartAndPrune(mainCheckout, { ...start, ...(branch ? { branch } : {}) }, how.isAlive)
  })
  let isSaved = false
  return (end) => {
    if (seq === undefined || isSaved) {
      return
    }
    isSaved = true
    recordedOrWarned(gate, how, () => {
      saveGateEnd(mainCheckout, seq, { endedAt: new Date(how.now()).toISOString(), ...end })
    })
  }
}

/**
 * Starts the script and waits for its end. A stop signal ends the run as stopped, and is sent on to the script; but
 * Ctrl+C, which reached the script too, and which it ends by as it answers it.
 */
async function runScript(
  gate: Gate,
  run: { readonly flags: readonly string[]; readonly checkout: string; readonly saveEnd: SaveEnd },
  how: GateHow
): Promise<ScriptEnd> {
  const script = how.start(path.join(run.checkout, 'scripts', `${gate}.sh`), run.flags, run.checkout)
  const stopListening = how.listen((signal) => {
    run.saveEnd({})
    if (signal !== 'SIGINT') {
      script.stop(signal)
    }
  })
  try {
    return await script.ended
  } finally {
    stopListening()
  }
}

/** What `record` gives, or none when it throws: the gate runs whether or not it is recorded. */
function recordedOrWarned<T>(gate: Gate, how: GateHow, record: () => T): T | undefined {
  try {
    return record()
  } catch (error) {
    // Any failure: git, the database busy past its timeout, the folder; none of them is the gate's
    how.warn(`The run of ${gate} is not recorded: ${toError(error).message}`)
    return undefined
  }
}

function exitCodeOf(end: ScriptEnd): number {
  if (end.exitCode !== undefined) {
    return end.exitCode
  }
  return end.signal ? SIGNAL_EXIT_CODE_BASE + os.constants.signals[end.signal] : 1
}

/** Starts a gate's script by bash, as `bash scripts/<gate>.sh` did, its stdio this process's. */
function startScript(script: string, flags: readonly string[], cwd: string): StartedScript {
  const child = runFile(script, flags, { cwd, stdio: 'inherit', reject: false })
  return {
    ended: child.then((result) => {
      const { exitCode, signal } = result
      if (exitCode === undefined && !signal) {
        throw toError(result)
      }
      return { ...(exitCode === undefined ? {} : { exitCode }), ...(signal ? { signal } : {}) }
    }),
    stop: (signal) => {
      child.kill(signal)
    },
  }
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

const REAL_HOW: GateHow = {
  run: runGit,
  start: startScript,
  isAlive: isProcessAlive,
  listen: listenForStops,
  now: Date.now,
  warn: (text) => {
    console.error(text)
  },
}
