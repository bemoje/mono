import type { RunFileSyncOptions } from './types/RunFileSyncOptions'
import type { SyncResult } from 'execa'
import { callFileByExtension } from './internal/callFileByExtension'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs a file by its extension and waits for it: what the asynchronous run of it starts, run as any synchronous
 * program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runFileSync(file: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runFileSync<OptionsType extends RunFileSyncOptions>(
  file: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runFileSync(
  file: string,
  args: readonly string[] = [],
  options: RunFileSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callFileByExtension(file, args, execaOptions)
  })
}
