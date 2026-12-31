import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from './RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunInstallOptions } from './RunInstallOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import { getPackageManager } from './getPackageManager'
import { pathOfCwdOption } from './pathOfCwdOption'

/**
 * Installs what the package.json files of the repo ask for, by the package manager of the repo, in the directory it runs
 * in, started with the options given.
 *
 * @throws As a run of a package manager does: when the install fails, unless `reject: false`.
 */
export async function runInstall(): Promise<RunResult<{}>>
// Without a default for the options, so that a callback in them is typed by
// them
export async function runInstall<OptionsType extends RunInstallOptions>(
  options?: OptionsType
): Promise<RunResult<OptionsType>>
export async function runInstall(options: RunInstallOptions = {}): Promise<unknown> {
  const { frozen, checkCache, ...runOptions } = options
  const { packageManager, args } = getPackageManager(pathOfCwdOption(options.cwd)).install({ frozen, checkCache })
  return await RUN_FUNCTION_OF_PACKAGE_MANAGER[packageManager](args, runOptions)
}
