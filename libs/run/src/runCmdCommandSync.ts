import type { RunCmdCommandSyncOptions } from './types/RunCmdCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callCmd } from './internal/callCmd'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runCmdCommand` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runCmdCommand` does, and as `execaSync` does.
 */
export function runCmdCommandSync(code: string): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runCmdCommandSync<OptionsType extends RunCmdCommandSyncOptions>(
  code: string,
  options?: OptionsType
): SyncResult<OptionsType>
export function runCmdCommandSync(code: string, options: RunCmdCommandSyncOptions = {}): unknown {
  return startChildAsRunSyncDoes(
    options,
    (execaOptions) => {
      return callCmd(code, execaOptions)
    },
    true
  )
}
