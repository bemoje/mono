import type { RunDlxSyncOptions } from './types/RunDlxSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManagerToRunPackageThatIsNotInstalled } from './internal/callPackageManagerToRunPackageThatIsNotInstalled'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs the bin of a package that is not installed and waits for it: what the asynchronous run of it starts, run as
 * any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runDlxSync(packageSpec: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runDlxSync<OptionsType extends RunDlxSyncOptions>(
  packageSpec: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runDlxSync(
  packageSpec: string,
  args: readonly string[] = [],
  options: RunDlxSyncOptions = {}
): unknown {
  const { bin, ...syncOptions } = options
  return startChildAsRunSyncDoes(syncOptions, (execaOptions) => {
    return callPackageManagerToRunPackageThatIsNotInstalled(packageSpec, bin, args, execaOptions)
  })
}
