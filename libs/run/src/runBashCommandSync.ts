import type { RunBashCommandSyncOptions } from './types/RunBashCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs bash code and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runBashCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
export function runBashCommandSync<OptionsType extends RunBashCommandSyncOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runBashCommandSync(
  code: string,
  args: readonly string[] = [],
  options: RunBashCommandSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callPosixShell('bash', { code }, args, execaOptions)
  })
}
