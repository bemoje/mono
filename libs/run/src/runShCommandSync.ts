import type { RunShCommandSyncOptions } from './types/RunShCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runShCommand` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runShCommand` does, and as `execaSync` does.
 */
export function runShCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runShCommandSync<OptionsType extends RunShCommandSyncOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runShCommandSync(
  code: string,
  args: readonly string[] = [],
  options: RunShCommandSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPosixShell('sh', { code }, args, execaOptions)
  })
}
