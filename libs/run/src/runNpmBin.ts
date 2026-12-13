import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunNpmBinOptions } from './types/RunNpmBinOptions'
import { callBinOfInstalledPackage } from './internal/callBinOfInstalledPackage'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts the bin of a package installed from cwd up (`of`: its package, by default the one named as the bin), as
 * `runFile` starts a file: a node script by node, with no .cmd shim and no cmd.exe, whose command line holds 8,191
 * characters at most.
 *
 * @example
 * ```ts
 * await runNpmBin('tsc', ['--noEmit'], { of: 'typescript' })
 * ```
 * @throws {Error} Before the start, if the package is not installed there or names no such bin, and as `runFile` does.
 */
export function runNpmBin(bin: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runNpmBin<OptionsType extends RunNpmBinOptions>(
  bin: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runNpmBin(bin: string, args: readonly string[] = [], options: RunNpmBinOptions = {}): unknown {
  const { of, ...runOptions } = options
  return startChildAsRunDoes(runOptions, (execaOptions) => {
    return callBinOfInstalledPackage(bin, of ?? bin, args, execaOptions)
  })
}
