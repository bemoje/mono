import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPwshCommandOptions } from './types/RunPwshCommandOptions'
import { callPowerShell } from './internal/callPowerShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts PowerShell 7 code, strict (errors and failing programs stop it), output in UTF-8, with `args` as `$args`, as
 * `runProgram` starts a program.
 *
 * @example
 * ```ts
 * await runPwshCommand('(Get-ChildItem $args[0]).Count', ['my dir'])
 * ```
 * @throws {Error} Before the start, if pwsh is not on the PATH.
 */
export function runPwshCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runPwshCommand<OptionsType extends RunPwshCommandOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runPwshCommand(
  code: string,
  args: readonly string[] = [],
  options: RunPwshCommandOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPowerShell({ code }, args, execaOptions)
  })
}
