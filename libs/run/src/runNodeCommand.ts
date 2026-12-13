import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunNodeCommandOptions } from './types/RunNodeCommandOptions'
import { callNode } from './internal/callNode'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts JavaScript code by the node of this process, with `args` as `process.argv.slice(1)`, as `runProgram` starts
 * a program.
 *
 * @example
 * ```ts
 * await runNodeCommand('console.log(process.argv.slice(1))', ['a b'])
 * ```
 */
export function runNodeCommand(code: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runNodeCommand<OptionsType extends RunNodeCommandOptions>(
  code: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runNodeCommand(
  code: string,
  args: readonly string[] = [],
  options: RunNodeCommandOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callNode('-e', [code, '--', ...args], execaOptions, [])
  })
}
