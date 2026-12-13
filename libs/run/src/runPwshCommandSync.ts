import type { RunPwshCommandSyncOptions } from './types/RunPwshCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPowerShell } from './internal/callPowerShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runPwshCommand` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runPwshCommand` does, and as `execaSync` does.
 */
export function runPwshCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runPwshCommandSync<OptionsType extends RunPwshCommandSyncOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runPwshCommandSync(
  code: string,
  args: readonly string[] = [],
  options: RunPwshCommandSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPowerShell({ code }, args, execaOptions)
  })
}
