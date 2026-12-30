import type { RunShCommandSyncOptions } from './types/RunShCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs sh code and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runShCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
