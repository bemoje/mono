import type { RunPackageManagerSyncOptions } from './types/RunPackageManagerSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runYarn` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runYarn` does, and as `execaSync` does.
 */
export function runYarnSync(args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runYarnSync<OptionsType extends RunPackageManagerSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runYarnSync(args: readonly string[] = [], options: RunPackageManagerSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPackageManager('yarn', args, execaOptions)
  })
}
