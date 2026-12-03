import type { RunTarget } from './types/RunTarget'
import type { SyncOptions } from 'execa'
import type { SyncResult } from 'execa'
import { execaSync } from 'execa'
import ignoreStdinUnlessInputIsGiven from './internal/ignoreStdinUnlessInputIsGiven'
import leaveCtrlCToChildThatOwnsTheTerminal from './internal/leaveCtrlCToChildThatOwnsTheTerminal'
import resolveRunTargetToExecaCall from './internal/resolveRunTargetToExecaCall'

/**
 * Starts a target with `execaSync`, as `run` does with execa, with the same defaults where execa's synchronous methods
 * have the option.
 *
 * @throws {Error} As `run` does, and as `execaSync` does.
 */
export function runSync<OptionsType extends SyncOptions = {}>(
  target: RunTarget,
  args: readonly string[] = [],
  options: OptionsType = {} as OptionsType
): SyncResult<OptionsType> {
  const call = resolveRunTargetToExecaCall(target, args, ignoreStdinUnlessInputIsGiven(options))
  const stopLeavingCtrlCToChild = leaveCtrlCToChildThatOwnsTheTerminal(call.options)
  try {
    return execaSync(call.file, call.fileArguments, call.options) as unknown as SyncResult<OptionsType>
  } finally {
    stopLeavingCtrlCToChild()
  }
}
