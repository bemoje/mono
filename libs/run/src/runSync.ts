import type { RunSyncOptions } from './types/RunSyncOptions'
import type { RunTarget } from './types/RunTarget'
import type { SyncOptions } from 'execa'
import type { SyncResult } from 'execa'
import decideWhoGetsCtrlC from './internal/decideWhoGetsCtrlC'
import { execaSync } from 'execa'
import fileThatMakesExecaStartProgram from './internal/fileThatMakesExecaStartProgram'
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
export function runSync(target: RunTarget, args?: readonly string[]): SyncResult<{}>
// Without a default for the options, so that a callback in them (`verbose`, a transform) is typed by them
export function runSync<OptionsType extends RunSyncOptions>(
  target: RunTarget,
  args?: readonly string[],
  options?: OptionsType
): SyncResult<OptionsType>
export function runSync(target: RunTarget, args: readonly string[] = [], options: RunSyncOptions = {}): unknown {
  const { ctrlC: askedCtrlC, ...callerOptions } = options
  if ('onLine' in options) {
    throw new TypeError('runSync has no onLine: no line can be told before the child has ended. Use run.')
  }
  const call = resolveRunTargetToExecaCall(target, args, ignoreStdinUnlessInputIsGiven<SyncOptions>(callerOptions))
  const program = findProgramOfCallOrThrow(call)
  throwWhenCommandLineIsTooLongForWindows(program, call)
  const ctrlC = decideWhoGetsCtrlC(askedCtrlC, call.options, true)
  const stopKeepingThisProcess = ctrlC === 'child' ? keepThisProcessFromEndingOnCtrlC() : () => {}
  try {
    return execaSync(fileThatMakesExecaStartProgram(call, program), call.fileArguments, call.options)
  } finally {
    stopKeepingThisProcess()
  }
}
