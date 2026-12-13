import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPackageManagerOptions } from './types/RunPackageManagerOptions'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts pnpm itself with its own `args`, as `runProgram` starts a program: by corepack where corepack started this
 * process, the version the `packageManager` field of the repo pins.
 *
 * @example
 * ```ts
 * await runPnpm(['install'])
 * ```
 */
export function runPnpm(args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runPnpm<OptionsType extends RunPackageManagerOptions>(
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runPnpm(args: readonly string[] = [], options: RunPackageManagerOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPackageManager('pnpm', args, execaOptions)
  })
}
