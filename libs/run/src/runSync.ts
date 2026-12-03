import type { RunSyncOptions } from './types/RunSyncOptions'
import type { RunTarget } from './types/RunTarget'
import type { SyncOptions } from 'execa'
import type { SyncResult } from 'execa'
import decideWhoGetsCtrlC from './internal/decideWhoGetsCtrlC'
import { execaSync } from 'execa'
import findProgramOfCallOrThrow from './internal/findProgramOfCallOrThrow'
import ignoreStdinUnlessInputIsGiven from './internal/ignoreStdinUnlessInputIsGiven'
import keepThisProcessFromEndingOnCtrlC from './internal/keepThisProcessFromEndingOnCtrlC'
import resolveRunTargetToExecaCall from './internal/resolveRunTargetToExecaCall'
import throwWhenCommandLineIsTooLongForWindows from './internal/throwWhenCommandLineIsTooLongForWindows'

/**
 * Starts a target with `execaSync`, as `run` does with execa, where execa's synchronous methods have the option. The
 * child is not ended with its tree, and off Windows it is always in the process group of this process: Ctrl+C reaches
 * it (`'both'` by default, `'parent'` is an error).
 *
 * @throws {Error} As `run` does, and as `execaSync` does.
 */
export function runSync<OptionsType extends RunSyncOptions = {}>(
  target: RunTarget,
  args: readonly string[] = [],
  options: OptionsType = {} as OptionsType
): SyncResult<OptionsType> {
  const { ctrlC: askedCtrlC, ...callerOptions } = options
  const call = resolveRunTargetToExecaCall(
    target,
    args,
    ignoreStdinUnlessInputIsGiven(callerOptions as SyncOptions)
  )
  throwWhenCommandLineIsTooLongForWindows(findProgramOfCallOrThrow(call), call)
  const ctrlC = decideWhoGetsCtrlC(askedCtrlC, call.options, true)
  const stopKeepingThisProcess = ctrlC === 'child' ? keepThisProcessFromEndingOnCtrlC() : () => {}
  try {
    return execaSync(call.file, call.fileArguments, call.options) as unknown as SyncResult<OptionsType>
  } finally {
    stopKeepingThisProcess()
  }
}
