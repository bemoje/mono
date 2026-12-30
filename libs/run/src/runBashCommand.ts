import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunBashCommandOptions } from './types/RunBashCommandOptions'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'
import type * as example from '../examples/runBashCommand.example'

/**
 * Starts bash code, strict (`-e`, `-o pipefail`), with `args` as `"$@"`, as `runProgram` starts a program. On Windows
 * the bash of Git.
 *
 * @throws {Error} Before the start, if bash is not there.
 * @see {@link example}
 */
export function runBashCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runBashCommand<OptionsType extends RunBashCommandOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runBashCommand(
  code: string,
  args: readonly string[] = [],
  options: RunBashCommandOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPosixShell('bash', { code }, args, execaOptions)
  })
}
