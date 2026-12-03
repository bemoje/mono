import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import type { RunTarget } from './types/RunTarget'
import endChildTreeOnWindowsWhereExecaDoesNot from './internal/endChildTreeOnWindowsWhereExecaDoesNot'
import endWholeTreeByDefault from './internal/endWholeTreeByDefault'
import { execa } from 'execa'
import ignoreStdinUnlessInputIsGiven from './internal/ignoreStdinUnlessInputIsGiven'
import leaveCtrlCToChildThatOwnsTheTerminal from './internal/leaveCtrlCToChildThatOwnsTheTerminal'
import resolveRunTargetToExecaCall from './internal/resolveRunTargetToExecaCall'

/**
 * Starts a target with execa: the options, the subprocess, the result and the error are execa's. Where it differs from
 * execa, only for an option the caller did not set:
 *
 * - `stdin` is `'ignore'` unless `stdin`, `stdio`, `input` or `inputFile` is given.
 * - A node child (`node`, `ts`, a `bin` that is a node script) gets `nodeOptions: []`, not this process's.
 * - Ending the child ends every process it started (`killDescendants`), except for a child whose stdin is the
 *   terminal: it gets Ctrl+C itself, and this process waits for it. On Windows this is done hidden, also when this
 *   process exits and for what the child left running after it exited.
 *
 * @example
 * ```ts
 * const { stdout } = await run('git', ['status', '--short'])
 * await run({ bin: 'prettier' }, ['--check', '.'], { stdout: 'inherit' })
 * for await (const line of run({ script: 'dev' })) console.log(line)
 * ```
 * @throws {Error} If the bin's package or tsx is not installed where it runs. A `TypeError` for a `shell` target with
 * `args`.
 */
export function run<OptionsType extends Options = {}>(
  target: RunTarget,
  args: readonly string[] = [],
  options: OptionsType = {} as OptionsType
): ResultPromise<OptionsType> {
  const call = resolveRunTargetToExecaCall(
    target,
    args,
    endWholeTreeByDefault(ignoreStdinUnlessInputIsGiven(options))
  )
  const stopLeavingCtrlCToChild = leaveCtrlCToChildThatOwnsTheTerminal(call.options)
  const subprocess = execa(call.file, call.fileArguments, call.options)
  void subprocess.then(stopLeavingCtrlCToChild, stopLeavingCtrlCToChild)
  endChildTreeOnWindowsWhereExecaDoesNot(subprocess, options)
  return subprocess as unknown as ResultPromise<OptionsType>
}
