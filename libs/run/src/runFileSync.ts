import type { RunFileSyncOptions } from './types/RunFileSyncOptions'
import type { SyncResult } from 'execa'
import { callFileByExtension } from './internal/callFileByExtension'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runFile` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runFile` does, and as `execaSync` does.
 */
export function runFileSync(file: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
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
