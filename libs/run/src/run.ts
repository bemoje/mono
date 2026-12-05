import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import type { RunOptions } from './types/RunOptions'
import type { RunTarget } from './types/RunTarget'
import callOnceChildHasClosedOrDidNotStart from './internal/callOnceChildHasClosedOrDidNotStart'
import decideWhoGetsCtrlC from './internal/decideWhoGetsCtrlC'
import endWholeTreeByDefault from './internal/endWholeTreeByDefault'
import { execa } from 'execa'
import fileThatMakesExecaStartProgram from './internal/fileThatMakesExecaStartProgram'
import findProgramOfCallOrThrow from './internal/findProgramOfCallOrThrow'
import ignoreStdinUnlessInputIsGiven from './internal/ignoreStdinUnlessInputIsGiven'
import keepThisProcessFromEndingOnCtrlC from './internal/keepThisProcessFromEndingOnCtrlC'
import prepareToEndChildTree from './internal/prepareToEndChildTree'
import putChildInConsoleOfThisProcessOnWindows from './internal/putChildInConsoleOfThisProcessOnWindows'
import resolveRunTargetToExecaCall from './internal/resolveRunTargetToExecaCall'
import settleAsCanceledWithoutStartingTheChild from './internal/settleAsCanceledWithoutStartingTheChild'
import startChildAskingItToEndByCtrlCOnWindows from './internal/startChildAskingItToEndByCtrlCOnWindows'
import tellEachLineOfPipedOutputToOnLine from './internal/tellEachLineOfPipedOutputToOnLine'
import throwWhenCommandLineIsTooLongForWindows from './internal/throwWhenCommandLineIsTooLongForWindows'

/** The options as execa takes them, with `stdin: 'ignore'` where the caller did not say what the child reads. */
type ExecaOptionsOfRun<OptionsType extends RunOptions> =
  Extract<keyof OptionsType, 'stdin' | 'stdio' | 'input' | 'inputFile'> extends never
    ? OptionsType & { stdin: 'ignore' }
    : OptionsType

/**
 * Starts a target with execa: the options (and `ctrlC`), the subprocess, the result and the error are execa's. Where
 * it differs from execa, for an option the caller did not set:
 *
 * - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given.
 * - A node child gets `nodeOptions: []`, not this process's, and no IPC channel unless `ipc`, `ipcInput` or
 *   `gracefulCancel` asks for one.
 * - Ending the child ends every process it started (`killDescendants`), also when this process ends and what the
 *   child left running after it exited. On Windows hidden, by a job object, which also holds what was started by a
 *   process that is gone (msys, launchers), by a helper, a Windows PowerShell that the first run starts; only Git's
 *   bash or sh waits for it, at most 2 s, once. Where `/proc` is there (Linux), by a variable of its own in the
 *   child's environment, which also what leaves its process group inherits. Elsewhere (macOS) only by execa's
 *   `killDescendants`, which needs a process group of its own: only the child for a `ctrlC` of `'child'` or `'both'`.
 * - On Windows SIGINT and SIGTERM ask a hidden child of its own console by a real Ctrl+C, as a signal does elsewhere,
 *   where it can be asked (`startChildAskingItToEndByCtrlCOnWindows`); execa ends it at once.
 * - A `cancelSignal` aborted already starts nothing: it settles as a canceled run (execa would start, then end it).
 *
 * @example
 * ```ts
 * const { stdout } = await run('git', ['status', '--short'])
 * await run({ bash: 'ls "$1" | wc -l' }, ['my dir'])
 * await run({ file: 'build.ts' }, [], { stdout: 'inherit' })
 * ```
 * @throws {Error} Before the start, if what the target needs is not there (`program not found on the PATH`), its
 * command line is too long for Windows, or `ctrlC` cannot be kept. A `TypeError` for `args` of a `cmd` target.
 */
export function run(target: RunTarget, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function run<OptionsType extends RunOptions>(
  target: RunTarget,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function run(target: RunTarget, args: readonly string[] = [], options: RunOptions = {}): unknown {
  const { ctrlC: askedCtrlC, onLine, ...callerOptions } = options
  // Before the target: cmd code sets UTF-8 only in a console of its own
  const execaOptions = putChildInConsoleOfThisProcessOnWindows(
    tellEachLineOfPipedOutputToOnLine(ignoreStdinUnlessInputIsGiven<Options>(callerOptions), onLine),
    askedCtrlC,
    false
  )
  const call = resolveRunTargetToExecaCall(target, args, execaOptions)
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
