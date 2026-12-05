import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from './RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunInstallOptions } from './types/RunInstallOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import { getPackageManager } from './getPackageManager'
import { pathOfCwdOption } from './internal/pathOfCwdOption'

/**
 * Installs what the package.json files of the repo ask for, by the package manager of the repo (`getPackageManager`),
 * in the folder it runs in (`cwd`), started by its function of `@bemoje/run` with the options given.
 *
 * @throws {Error} As that function does: an `ExecaError` when the install fails, unless `reject: false`.
 */
export async function runInstall(): Promise<RunResult<{}>>
// Without a default for the options, so that a callback in them (`onLine`) is typed by them
export async function runInstall<OptionsType extends RunInstallOptions>(
  options?: OptionsType
): Promise<RunResult<OptionsType>>
export async function runInstall(options: RunInstallOptions = {}): Promise<unknown> {
  const { frozen, ...runOptions } = options
  const { packageManager, args } = getPackageManager(pathOfCwdOption(options.cwd)).install({ frozen })
  return await RUN_FUNCTION_OF_PACKAGE_MANAGER[packageManager](args, runOptions)
}
