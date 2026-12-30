import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunCmdCommandOptions } from './types/RunCmdCommandOptions'
import { callCmd } from './internal/callCmd'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts cmd.exe code, on Windows, as run starts any program. It has no strict mode, and takes no args: put them in
 * the code, or run a .cmd file as a file. Its output is UTF-8 where it does not share the terminal.
 *
 * @throws Before the start, if this is not Windows, or the code is longer than cmd.exe runs.
 */
export function runCmdCommand(code: string): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
export function runCmdCommand<OptionsType extends RunCmdCommandOptions>(
  code: string,
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runCmdCommand(code: string, options: RunCmdCommandOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callCmd(code, execaOptions)
  })
}
