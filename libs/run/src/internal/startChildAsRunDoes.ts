import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'
import callOnceChildHasClosedOrDidNotStart from './callOnceChildHasClosedOrDidNotStart'
import decideWhoGetsCtrlC from './decideWhoGetsCtrlC'
import endWholeTreeByDefault from './endWholeTreeByDefault'
import { execa } from 'execa'
import fileThatMakesExecaStartProgram from './fileThatMakesExecaStartProgram'
import findProgramOfCallOrThrow from './findProgramOfCallOrThrow'
import ignoreStdinUnlessInputIsGiven from './ignoreStdinUnlessInputIsGiven'
import keepThisProcessFromEndingOnCtrlC from './keepThisProcessFromEndingOnCtrlC'
import prepareToEndChildTree from './prepareToEndChildTree'
import putChildInConsoleOfThisProcessOnWindows from './putChildInConsoleOfThisProcessOnWindows'
import settleAsCanceledWithoutStartingTheChild from './settleAsCanceledWithoutStartingTheChild'
import startChildAskingItToEndByCtrlCOnWindows from './startChildAskingItToEndByCtrlCOnWindows'
import tellEachLineOfPipedOutputToOnLine from './tellEachLineOfPipedOutputToOnLine'
import throwWhenCommandLineIsTooLongForWindows from './throwWhenCommandLineIsTooLongForWindows'

/**
 * Starts with execa the call that `callOf` builds from the options as execa takes them, as every function of run
 * does (see `runProgram`): Ctrl+C, the console on Windows, the tree, the ask, and a `cancelSignal` aborted already.
 *
 * @throws {Error} Before the start, as `runProgram` documents.
 */
export default function startChildAsRunDoes(
  options: RunProgramOptions,
  callOf: (execaOptions: Options) => {
    file: string
    fileArguments: readonly string[]
    options: Options
    orphansWhatItStarts?: boolean
  }
): unknown {
  const { ctrlC: askedCtrlC, onLine, ...callerOptions } = options
  // Before the call: cmd code sets UTF-8 only in a console of its own
  const execaOptions = putChildInConsoleOfThisProcessOnWindows(
    tellEachLineOfPipedOutputToOnLine(ignoreStdinUnlessInputIsGiven<Options>(callerOptions), onLine),
    askedCtrlC,
    false
  )
  const call = callOf(execaOptions)
  const program = findProgramOfCallOrThrow(call)
  throwWhenCommandLineIsTooLongForWindows(program, call)
  const ctrlC = decideWhoGetsCtrlC(askedCtrlC, call.options, false)
  if (call.options.cancelSignal?.aborted) {
    return settleAsCanceledWithoutStartingTheChild(call.file, call.fileArguments, call.options)
  }
  const stopKeepingThisProcess = ctrlC === 'child' ? keepThisProcessFromEndingOnCtrlC() : () => {}
  // Only msys code orphans what it starts
  const isMsys = call.orphansWhatItStarts === true
  const childTree = prepareToEndChildTree(call.options, isMsys)
  const startOptions = endWholeTreeByDefault(childTree.options, ctrlC)
  const subprocess = startChildAskingItToEndByCtrlCOnWindows(program, startOptions, isMsys, () =>
    execa(fileThatMakesExecaStartProgram(call, program), call.fileArguments, startOptions)
  )
  callOnceChildHasClosedOrDidNotStart(subprocess.nodeChildProcess, stopKeepingThisProcess)
  childTree.followChild(subprocess)
  return subprocess
}
