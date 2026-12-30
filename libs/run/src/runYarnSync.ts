import type { RunPackageManagerSyncOptions } from './types/RunPackageManagerSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs yarn itself and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runYarnSync(args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runYarnSync<OptionsType extends RunPackageManagerSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runYarnSync(args: readonly string[] = [], options: RunPackageManagerSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPackageManager('yarn', args, execaOptions)
  })
}
