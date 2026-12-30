import type { RunPackageManagerSyncOptions } from './types/RunPackageManagerSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs pnpm itself and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runPnpmSync(args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runPnpmSync<OptionsType extends RunPackageManagerSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runPnpmSync(args: readonly string[] = [], options: RunPackageManagerSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPackageManager('pnpm', args, execaOptions)
  })
}
