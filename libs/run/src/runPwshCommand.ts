import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPwshCommandOptions } from './types/RunPwshCommandOptions'
import { callPowerShell } from './internal/callPowerShell'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts PowerShell 7 code, strict (errors and failing programs stop it), output in UTF-8, with `args` as its
 * arguments (`$args[0]` on), as run starts any program.
 *
 * @throws Before the start, if pwsh is not on the PATH.
 */
export function runPwshCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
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
