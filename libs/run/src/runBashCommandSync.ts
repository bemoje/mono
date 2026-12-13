import type { RunBashCommandSyncOptions } from './types/RunBashCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runBashCommand` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runBashCommand` does, and as `execaSync` does.
 */
export function runBashCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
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
