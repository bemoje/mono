import type { Options } from 'execa'
import type { RunProgramOptions } from '../types/RunProgramOptions'
import { callOnceChildHasClosedOrDidNotStart } from './callOnceChildHasClosedOrDidNotStart'
import { decideWhoGetsCtrlC } from './decideWhoGetsCtrlC'
import { endWholeTreeByDefault } from './endWholeTreeByDefault'
import { execa } from 'execa'
import { fileThatMakesExecaStartProgram } from './fileThatMakesExecaStartProgram'
import { findProgramOfCallOrThrow } from './findProgramOfCallOrThrow'
import { ignoreStdinUnlessInputIsGiven } from './ignoreStdinUnlessInputIsGiven'
import { keepThisProcessFromEndingOnCtrlC } from './keepThisProcessFromEndingOnCtrlC'
import { prepareToEndChildTree } from './prepareToEndChildTree'
import { prepareToStartInBackground } from './prepareToStartInBackground'
import { putChildInConsoleOfThisProcessOnWindows } from './putChildInConsoleOfThisProcessOnWindows'
import { settleAsCanceledWithoutStartingTheChild } from './settleAsCanceledWithoutStartingTheChild'
import { showWindowOfGuiProgramOnWindows } from './showWindowOfGuiProgramOnWindows'
import { startChildAskingItToEndByCtrlCOnWindows } from './startChildAskingItToEndByCtrlCOnWindows'
import { startChildHeldInHiddenConsoleOnWindows } from './startChildHeldInHiddenConsoleOnWindows'
import { tellEachLineOfPipedOutputToOnLine } from './tellEachLineOfPipedOutputToOnLine'
import { throwWhenCommandLineIsTooLongForWindows } from './throwWhenCommandLineIsTooLongForWindows'

/**
 * Starts with execa the call that `callOf` builds from the options as execa takes them, as every function of run
 * does: Ctrl+C, the console on Windows, the tree, the ask, a cancel signal aborted already, and a start in the
 * background.
 *
 * @throws Before the start, as a run of a program does.
 */
export function startChildAsRunDoes(
  options: RunProgramOptions,
  callOf: (execaOptions: Options) => {
    file: string
    fileArguments: readonly string[]
    options: Options
    orphansWhatItStarts?: boolean
  }
): unknown {
  const { ctrlC: askedCtrlC, onLine, background, ...callerOptions } = options
  const inBackground = background ? prepareToStartInBackground(callerOptions, onLine) : undefined
  let subprocess: ReturnType<typeof execa> | undefined
  try {
    subprocess = startChild(
      inBackground?.options ?? callerOptions,
      askedCtrlC,
      onLine,
      callOf
    ) as typeof subprocess
    return subprocess
  } finally {
    inBackground?.afterStart(subprocess)
  }
}

function startChild(
  callerOptions: Options,
  askedCtrlC: RunProgramOptions['ctrlC'],
  onLine: RunProgramOptions['onLine'],
  callOf: Parameters<typeof startChildAsRunDoes>[1]
): unknown {
  // Before the call: cmd code sets UTF-8 only in a console of its own
  const execaOptions = putChildInConsoleOfThisProcessOnWindows(
    tellEachLineOfPipedOutputToOnLine(ignoreStdinUnlessInputIsGiven<Options>(callerOptions), onLine),
    askedCtrlC,
    { isPutWhateverCtrlCAsks: false }
  )
  const call = callOf(execaOptions)
  const program = findProgramOfCallOrThrow(call)
  const shownOptions = showWindowOfGuiProgramOnWindows(program, call.options)
  throwWhenCommandLineIsTooLongForWindows(program, { ...call, options: shownOptions })
  // Not by the shown options: a GUI program is in no console
  const ctrlC = decideWhoGetsCtrlC(askedCtrlC, call.options, { isSync: false })
  if (call.options.cancelSignal?.aborted) {
    return settleAsCanceledWithoutStartingTheChild(call.file, call.fileArguments, call.options)
  }
  const stopKeepingThisProcess = ctrlC === 'child' ? keepThisProcessFromEndingOnCtrlC() : () => {}
  // Only msys code orphans what it starts
  const isMsys = call.orphansWhatItStarts === true
  const childTree = prepareToEndChildTree(shownOptions, { orphansWhatItStarts: isMsys })
  const startOptions = endWholeTreeByDefault(childTree.options, ctrlC)
  const start = () => {
    return startChildHeldInHiddenConsoleOnWindows(startOptions, () => {
      return execa(fileThatMakesExecaStartProgram(call, program), call.fileArguments, startOptions)
    })
  }
  const subprocess = startChildAskingItToEndByCtrlCOnWindows(program, startOptions, start, { isMsys })
  callOnceChildHasClosedOrDidNotStart(subprocess.nodeChildProcess, stopKeepingThisProcess)
  childTree.followChild(subprocess)
  return subprocess
}
