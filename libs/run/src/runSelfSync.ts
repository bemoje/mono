import type { RunSelfSyncOptions } from './types/RunSelfSyncOptions'
import type { SyncResult } from 'execa'
import { callSelf } from './internal/callSelf'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runSelf` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runSelf` does, and as `execaSync` does.
 */
export function runSelfSync(args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runSelfSync<OptionsType extends RunSelfSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runSelfSync(args: readonly string[] = [], options: RunSelfSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callSelf(args, execaOptions)
  })
}
