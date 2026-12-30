import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from './RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunConstraintsOptions } from './RunConstraintsOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import { getPackageManager } from './getPackageManager'
import { pathOfCwdOption } from './pathOfCwdOption'

/**
 * Checks the rules of the repo over its package.json files (`yarn constraints`), by the package manager of the repo,
 * started with the options given.
 *
 * @returns The run, which has failed when a rule is broken. Nothing when the package manager has no such check.
 * @throws As a run of a package manager does: when it fails, unless `reject: false`.
 */
export async function runConstraints(options: RunConstraintsOptions = {}): Promise<RunResult | undefined> {
  const { fix, ...runOptions } = options
  const call = getPackageManager(pathOfCwdOption(options.cwd)).constraints({ fix })
  return call && (await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, runOptions))
}
