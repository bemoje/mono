import type { RunDlxSyncOptions } from './types/RunDlxSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManagerToRunPackageThatIsNotInstalled } from './internal/callPackageManagerToRunPackageThatIsNotInstalled'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runDlx` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runDlx` does, and as `execaSync` does.
 */
export function runDlxSync(packageSpec: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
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
