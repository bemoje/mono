import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunCmdCommandOptions } from './types/RunCmdCommandOptions'
import { callCmd } from './internal/callCmd'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts cmd.exe code, on Windows, as `runProgram` starts a program. It has no strict mode, and takes no args: put
 * them in the code, or run a .cmd file by `runFile`. Its output is UTF-8 where it does not share the terminal.
 *
 * @example
 * ```ts
 * await runCmdCommand('dir /b | find /c /v ""')
 * ```
 * @throws {Error} Before the start, if this is not Windows, or the code is longer than cmd.exe runs.
 */
export function runCmdCommand(code: string): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runCmdCommand<OptionsType extends RunCmdCommandOptions>(
  code: string,
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runCmdCommand(code: string, options: RunCmdCommandOptions = {}): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callCmd(code, execaOptions)
  })
}
