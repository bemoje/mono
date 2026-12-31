import type { RunProgramOptions } from '../types/RunProgramOptions'
import type { SyncOptions } from 'execa'
import { decideWhoGetsCtrlC } from './decideWhoGetsCtrlC'
import { execaSync } from 'execa'
import { fileThatMakesExecaStartProgram } from './fileThatMakesExecaStartProgram'
import { findProgramOfCallOrThrow } from './findProgramOfCallOrThrow'
import { ignoreStdinUnlessInputIsGiven } from './ignoreStdinUnlessInputIsGiven'
import { keepThisProcessFromEndingOnCtrlC } from './keepThisProcessFromEndingOnCtrlC'
import { putChildInConsoleOfThisProcessOnWindows } from './putChildInConsoleOfThisProcessOnWindows'
import { showWindowOfGuiProgramOnWindows } from './showWindowOfGuiProgramOnWindows'
import { throwWhenCommandLineIsTooLongForWindows } from './throwWhenCommandLineIsTooLongForWindows'

/**
 * Starts with execa's synchronous method the call that `callOf` builds from the options as execa takes them, as every
 * synchronous function of run does. On Windows the child is put in the console of this process, unless
 * `isLeftInConsoleOfItsOwn` and the child is not asked to get Ctrl+C.
 *
 * @throws As a run of a program does, and as execa's synchronous method does.
 * @throws A TypeError for a line listener or a start in the background, which a synchronous run cannot keep.
 */
export function startChildAsRunSyncDoes(
  options: SyncOptions & Pick<RunProgramOptions, 'ctrlC'>,
  callOf: (execaOptions: SyncOptions) => { file: string; fileArguments: readonly string[]; options: SyncOptions },
  { isLeftInConsoleOfItsOwn = false }: { isLeftInConsoleOfItsOwn?: boolean } = {}
): unknown {
  const { ctrlC: askedCtrlC, ...callerOptions } = options
  if ('onLine' in options) {
    throw new TypeError(
      'A synchronous run has no onLine: no line can be told before the child has ended. Use the function without Sync.'
    )
  }
  if ('background' in options && options.background) {
    throw new TypeError(
      'A synchronous run has no background: it waits for its child. Use the function without Sync.'
    )
  }
  const execaOptions = putChildInConsoleOfThisProcessOnWindows(
    ignoreStdinUnlessInputIsGiven<SyncOptions>(callerOptions),
    askedCtrlC,
    { isPutWhateverCtrlCAsks: !isLeftInConsoleOfItsOwn }
  )
  const call = callOf(execaOptions)
  const program = findProgramOfCallOrThrow(call)
  throwWhenCommandLineIsTooLongForWindows(program, call)
  const ctrlC = decideWhoGetsCtrlC(askedCtrlC, call.options, { isSync: true })
  const stopKeepingThisProcess = ctrlC === 'child' ? keepThisProcessFromEndingOnCtrlC() : () => {}
  try {
    return execaSync(
      fileThatMakesExecaStartProgram(call, program),
      call.fileArguments,
      showWindowOfGuiProgramOnWindows(program, call.options)
    )
  } finally {
    stopKeepingThisProcess()
  }
}
