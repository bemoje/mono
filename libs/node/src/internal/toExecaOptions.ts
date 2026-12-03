import MAX_OUTPUT_LENGTH from './MAX_OUTPUT_LENGTH'
import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'

/** How long an ended program gets to end on its own before it is forced, where the system can ask it. */
const DEFAULT_GRACE_MS = 3000

/**
 * The options of execa for a run of `runProgram`, on Windows or elsewhere.
 *
 * - Every process is started hidden (`windowsHide`), whatever the caller asks.
 * - Elsewhere, execa ends the whole tree (`killDescendants`: the child gets its own process group, which is signaled,
 *   SIGTERM, then SIGKILL after the grace period) and does so when this process ends (`cleanup`). Not for inherited
 *   output: a child in a group of its own is not in the terminal's foreground group, so it would not get Ctrl+C or a
 *   resize from the terminal, and it would have no /dev/tty for a prompt. That child stays in this process's group, and
 *   only it is ended.
 * - On Windows, `runProgram` ends the tree itself, hidden (`endProcessTree`, `endOnExit`): execa starts taskkill
 *   without hiding it, and its cleanup would end the child alone.
 */
export default function toExecaOptions(options: RunProgramOptions, isWindows: boolean): Options {
  const { cwd, env, stdio = 'pipe', input, onLine, graceMs = DEFAULT_GRACE_MS, detached = false } = options
  const pipe = (name: 'stdout' | 'stderr') =>
    onLine
      ? ([
          {
            *transform(line: string) {
              onLine(line.replace(/\r?\n$/, ''), name)
              yield line
            },
            preserveNewlines: true,
          },
          'pipe',
        ] as const)
      : 'pipe'
  return {
    cwd,
    env,
    ...(input === undefined ? { stdin: stdio === 'pipe' ? 'ignore' : stdio } : { input }),
    stdout: stdio === 'pipe' ? pipe('stdout') : stdio,
    stderr: stdio === 'pipe' ? pipe('stderr') : stdio,
    all: stdio === 'pipe',
    encoding: 'utf8',
    stripFinalNewline: false,
    maxBuffer: MAX_OUTPUT_LENGTH,
    reject: false,
    windowsHide: true,
    detached,
    killDescendants: !isWindows && stdio !== 'inherit',
    cleanup: !isWindows,
    forceKillAfterDelay: graceMs,
  }
}
