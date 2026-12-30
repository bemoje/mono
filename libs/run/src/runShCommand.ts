import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunShCommandOptions } from './types/RunShCommandOptions'
import { callPosixShell } from './internal/callPosixShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts sh code, strict (`-e`), with `args` as `"$@"`, as run starts any program. On Windows the sh of Git.
 *
 * @throws Before the start, if sh is not there.
 */
export function runShCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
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
