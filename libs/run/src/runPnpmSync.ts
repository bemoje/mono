import type { RunPackageManagerSyncOptions } from './types/RunPackageManagerSyncOptions'
import type { SyncResult } from 'execa'
import { callPackageManager } from './internal/callPackageManager'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runPnpm` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runPnpm` does, and as `execaSync` does.
 */
export function runPnpmSync(args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runPnpmSync<OptionsType extends RunPackageManagerSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runPnpmSync(args: readonly string[] = [], options: RunPackageManagerSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPackageManager('pnpm', args, execaOptions)
  })
}
