import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPackageManagerOptions } from './types/RunPackageManagerOptions'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts yarn itself with its own `args`, as run starts any program: by corepack where corepack started this process,
 * the version that the package manager field of the repo pins.
 */
export function runYarn(args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
export function runYarn<OptionsType extends RunPackageManagerOptions>(
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runYarn(args: readonly string[] = [], options: RunPackageManagerOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPackageManager('yarn', args, execaOptions)
  })
}
