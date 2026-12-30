import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPackageManagerOptions } from './types/RunPackageManagerOptions'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts npm itself with its own `args`, as run starts any program.
 */
export function runNpm(args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
export function runNpm<OptionsType extends RunPackageManagerOptions>(
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runNpm(args: readonly string[] = [], options: RunPackageManagerOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPackageManager('npm', args, execaOptions)
  })
}
