import type { RunPwshCommandSyncOptions } from './types/RunPwshCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPowerShell } from './internal/callPowerShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs PowerShell code and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runPwshCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
