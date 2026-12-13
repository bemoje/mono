import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunShCommandOptions } from './types/RunShCommandOptions'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts sh code, strict (`-e`), with `args` as `"$@"`, as `runProgram` starts a program. On Windows the sh of Git.
 *
 * @example
 * ```ts
 * await runShCommand('echo "$# args: $@"', ['a', 'b c'])
 * ```
 * @throws {Error} Before the start, if sh is not there.
 */
export function runShCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runShCommand<OptionsType extends RunShCommandOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runShCommand(
  code: string,
  args: readonly string[] = [],
  options: RunShCommandOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPosixShell('sh', { code }, args, execaOptions)
  })
}
