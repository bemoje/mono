import type { RunNodeCommandSyncOptions } from './types/RunNodeCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callNode } from './internal/callNode'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs node code and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runNodeCommandSync(code: string, args?: readonly string[]): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
