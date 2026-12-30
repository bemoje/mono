import type { RunSelfSyncOptions } from './types/RunSelfSyncOptions'
import type { SyncResult } from 'execa'
import { callSelf } from './internal/callSelf'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs the program of this process again and waits for it: what the asynchronous run of it starts, run as any
 * synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runSelfSync(args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runSelfSync<OptionsType extends RunSelfSyncOptions>(
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runSelfSync(args: readonly string[] = [], options: RunSelfSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callSelf(args, execaOptions)
  })
}
