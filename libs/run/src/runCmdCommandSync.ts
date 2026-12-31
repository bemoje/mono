import type { RunCmdCommandSyncOptions } from './types/RunCmdCommandSyncOptions'
import type { SyncResult } from 'execa'
import { callCmd } from './internal/callCmd'
import { startChildAsRunSyncDoes } from './internal/startChildAsRunSyncDoes'

/**
 * Runs cmd code and waits for it: what the asynchronous run of it starts, run as any synchronous program.
 *
 * @throws As the asynchronous run does, and as execa's synchronous method does.
 */
export function runCmdCommandSync(code: string): SyncResult<{}>
// No default for the options, so that a callback in them, such as a
// transform, is typed by them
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
    { isLeftInConsoleOfItsOwn: true }
  )
}
