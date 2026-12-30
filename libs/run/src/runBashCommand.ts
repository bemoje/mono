import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunBashCommandOptions } from './types/RunBashCommandOptions'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'
import type * as example from '../examples/runBashCommand.example'

/**
 * Starts bash code, strict (`-e`, `-o pipefail`), with `args` as `"$@"`, as run starts any program. On Windows the
 * bash of Git.
 *
 * @throws Before the start, if bash is not there.
 * @see {@link example}
 */
export function runBashCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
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
