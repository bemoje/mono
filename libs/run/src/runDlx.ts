import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunDlxOptions } from './types/RunDlxOptions'
import { callPackageManagerToRunPackageThatIsNotInstalled } from './internal/callPackageManagerToRunPackageThatIsNotInstalled'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Fetches a package that is not installed and starts its bin (`bin`: by default the one named as the package, without
 * its scope), by the package manager of the repo of cwd, as `runProgram` starts a program.
 *
 * @example
 * ```ts
 * await runDlx('@arethetypeswrong/cli', ['--pack'], { bin: 'attw' })
 * ```
 */
export function runDlx(packageSpec: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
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
