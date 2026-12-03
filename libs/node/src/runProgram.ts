import assertProgramFound from './internal/assertProgramFound'
import endLeftBehind from './internal/endLeftBehind'
import endOnExit from './internal/endOnExit'
import endProcessTree from './internal/endProcessTree'
import { execa } from 'execa'
import platform from './internal/platform'
import settle from './internal/settle'
import toExecaOptions from './internal/toExecaOptions'
import toProgramResult from './internal/toProgramResult'

/** The options of `runProgram`. */
export interface RunProgramOptions {
  /** The folder it runs in. Default: the current working directory. */
  cwd?: string
  /** Variables added to the environment of this process. One set to undefined is left out. */
  env?: Record<string, string | undefined>
  /**
   * - `pipe` (the default): what it writes is captured, and each line is told to `onLine` as it comes. It reads
   *   nothing, unless `input` is given.
   * - `inherit`: it reads and writes the terminal of this process, and Ctrl+C is left to it: this process does not end
   *   before it does.
   * - `ignore`: it reads nothing, and what it writes is dropped.
   */
  stdio?: 'pipe' | 'inherit' | 'ignore'
  /** What it reads, as if typed, followed by the end of the input. */
  input?: string
  /** Told each line that it writes, without its line break, as it comes. With `stdio: 'pipe'` only. */
  onLine?: (line: string, stream: 'stdout' | 'stderr') => void
  /**
   * When aborted, the program is ended, and every process it started with it. One that is aborted already is not
   * started: it resolves as canceled, with exit code 1.
   */
  signal?: AbortSignal
  /** Ends it, as `signal` does, when it has run this long. */
  timeoutMs?: number
  /**
   * How long a program that is ended gets to end on its own before it is forced, where the system can ask a program
   * to end. Default: 5000.
   */
  graceMs?: number
  /**
   * It runs on its own: it is not ended when this process ends, and with `stdio: 'ignore'` this process can end before
   * it does. `signal` and `timeoutMs` still end it.
   */
  detached?: boolean
  /** A program that fails (an exit code that is not 0, canceled or timed out) throws a `ProgramError`. */
  throwOnFailure?: boolean
}

/** How a program ended, and what it wrote. */
export interface ProgramResult {
  /** Its exit code: 1 when it did not end on its own (ended by a signal, or canceled before it started). */
  exitCode: number
  /** What it wrote to stdout. Empty unless `stdio` is `pipe`. */
  stdout: string
  /** What it wrote to stderr. Empty unless `stdio` is `pipe`. */
  stderr: string
  /** What it wrote to both. In the order it came, except from `runProgramSync`: stdout, then stderr. */
  output: string
  /** Whether it was ended because `signal` was aborted. */
  canceled: boolean
  /** Whether it was ended because it ran for `timeoutMs`. */
  timedOut: boolean
  /** The name of the signal that ended it, when one did. */
  endedBySignal: string | undefined
}

/**
 * Starts a program with its arguments, without a shell, and resolves when it has ended (it and the output it holds
 * open), with its exit code and what it wrote. Other work goes on in this process while it runs. Each argument reaches
 * the program as it is, on every system, also a program that is a script of the system's shell.
 *
 * A program that ends with an exit code that is not 0 is a result, not an error, unless `throwOnFailure` is set.
 *
 * Ending it, by `signal`, by `timeoutMs`, or because this process ends, ends every process it started too: it is
 * asked to end where the system can ask, and forced after `graceMs`. With inherited output, only the program itself is
 * ended where it would otherwise lose the terminal.
 *
 * @throws {Error} If the program cannot be started (code ENOENT when there is no such program), or it writes more
 * than can be kept (rejects). A `ProgramError` when it fails and `throwOnFailure` is set.
 */
export async function runProgram(
  program: string,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): Promise<ProgramResult> {
  const { cwd, env, stdio = 'pipe', signal, timeoutMs, detached = false, throwOnFailure = false } = options
  if (signal?.aborted) {
    const result = { exitCode: 1, stdout: '', stderr: '', output: '', canceled: true, timedOut: false }
    return settle(program, args, { ...result, endedBySignal: undefined }, throwOnFailure)
  }
  assertProgramFound(program, cwd, env)
  const isWindows = platform.isWindows()

  // Ctrl+C reaches the program as well: it decides when it ends (vitest in watch mode), not this process
  const leaveSigintToChild = () => {}
  const cleanups: (() => void)[] = [() => process.off('SIGINT', leaveSigintToChild)]
  if (stdio === 'inherit') {
    process.on('SIGINT', leaveSigintToChild)
  }
  try {
    const subprocess = execa(program, args, toExecaOptions(options, isWindows))
    const startedAt = Date.now()
    const child = subprocess.nodeChildProcess
    let exitedAt: number | undefined
    child.once('exit', () => (exitedAt = Date.now()))
    if (detached) {
      child.unref()
    } else if (isWindows) {
      cleanups.push(endOnExit(child))
    }

    let stoppedBy: 'signal' | 'timeout' | undefined
    const stop = (by: 'signal' | 'timeout') => {
      if (stoppedBy) {
        return
      }
      stoppedBy = by
      if (!isWindows) {
        // execa signals the tree, and forces it after the grace period
        subprocess.kill()
      } else if (exitedAt === undefined) {
        endProcessTree(child)
      } else {
        // What it left running holds its output open: the run has not ended
        void endLeftBehind(child.pid!, startedAt + 1, exitedAt)
      }
    }
    if (signal) {
      const onAbort = () => stop('signal')
      signal.addEventListener('abort', onAbort, { once: true })
      cleanups.push(() => signal.removeEventListener('abort', onAbort))
    }
    if (timeoutMs !== undefined) {
      const timer = setTimeout(() => stop('timeout'), timeoutMs)
      cleanups.push(() => clearTimeout(timer))
    }

    const run = await subprocess
    const stopped = { canceled: stoppedBy === 'signal', timedOut: stoppedBy === 'timeout' }
    return settle(program, args, toProgramResult(run, stopped), throwOnFailure)
  } finally {
    for (const cleanup of cleanups) {
      cleanup()
    }
  }
}
