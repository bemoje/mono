import type { RunNodeCommandSyncOptions } from './types/RunNodeCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callNode } from './internal/callNode'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Starts what `runNodeCommand` starts, with `execaSync`, as `runProgramSync` does.
 *
 * @throws {Error} As `runNodeCommand` does, and as `execaSync` does.
 */
export function runNodeCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runNodeCommandSync<OptionsType extends RunNodeCommandSyncOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runNodeCommandSync(
  code: string,
  args: readonly string[] = [],
  options: RunNodeCommandSyncOptions = {}
): unknown {
  return startChildAsRunSyncDoes(options, (execaOptions) => {
    return callNode('-e', [code, '--', ...args], execaOptions, [])
  })
}
