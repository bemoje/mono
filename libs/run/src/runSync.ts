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
import putChildInConsoleOfThisProcessOnWindows from './internal/putChildInConsoleOfThisProcessOnWindows'
import resolveRunTargetToExecaCall from './internal/resolveRunTargetToExecaCall'
import throwWhenCommandLineIsTooLongForWindows from './internal/throwWhenCommandLineIsTooLongForWindows'

/**
 * Starts a target with `execaSync`, as `run` does with execa, where execa's synchronous methods have the option. The
 * child is not ended with its tree, and Ctrl+C reaches it: it is in the process group of this process, on Windows in
 * its console (`'both'` by default, `'parent'` is an error). Except cmd code on Windows, which keeps a console of its
 * own, where its output is UTF-8, unless `ctrlC` asks for the child.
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
  const execaOptions = putChildInConsoleOfThisProcessOnWindows(
    ignoreStdinUnlessInputIsGiven<SyncOptions>(callerOptions),
    askedCtrlC,
    !(typeof target === 'object' && 'cmd' in target)
  )
  const call = resolveRunTargetToExecaCall(target, args, execaOptions)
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
