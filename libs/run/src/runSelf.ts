import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunSelfOptions } from './types/RunSelfOptions'
import { callSelf } from './internal/callSelf'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts the program of this process again, with `args`, as `runProgram` starts a program: the same node, with its
 * flags (`process.execArgv`, such as the loader of tsx), and the same script (`process.argv[1]`). As node's `fork`, but
 * with no IPC channel unless `ipc`. For a CLI that runs one of its commands as a child: with `detached: true` one that
 * goes on when this process ends.
 *
 * @example
 * ```ts
 * runSelf(['index'], { detached: true, stdio: 'ignore', reject: false }).nodeChildProcess.unref()
 * ```
 * @throws {Error} Before the start, if this process runs no script (`node -e`, the REPL).
 */
export function runSelf(args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runSelf<OptionsType extends RunSelfOptions>(
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runSelf(args: readonly string[] = [], options: RunSelfOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callSelf(args, execaOptions)
  })
}
