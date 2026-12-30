import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunDlxOptions } from './types/RunDlxOptions'
import { callPackageManagerToRunPackageThatIsNotInstalled } from './internal/callPackageManagerToRunPackageThatIsNotInstalled'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Fetches a package that is not installed and starts its bin (by default the one named as the package, without its
 * scope), by the package manager of the repo of cwd, as run starts any program.
 */
export function runDlx(packageSpec: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
export function runDlx<OptionsType extends RunDlxOptions>(
  packageSpec: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runDlx(packageSpec: string, args: readonly string[] = [], options: RunDlxOptions = {}): unknown {
  const { bin, ...runOptions } = options
  return startChildAsRunDoes(runOptions, (execaOptions) => {
    return callPackageManagerToRunPackageThatIsNotInstalled(packageSpec, bin, args, execaOptions)
  })
}
