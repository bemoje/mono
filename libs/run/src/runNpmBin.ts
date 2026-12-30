import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunNpmBinOptions } from './types/RunNpmBinOptions'
import { callBinOfInstalledPackage } from './internal/callBinOfInstalledPackage'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'
import type * as example from '../examples/runNpmBin.example'

/**
 * Starts the bin of a package installed from cwd up (by default the package named as the bin), as a file is run: a
 * node script by node, with no .cmd shim and no cmd.exe, whose command line holds 8,191 characters at most.
 *
 * @throws Before the start, if the package is not installed there or names no such bin, and for what a run of a file
 * throws.
 * @see {@link example}
 */
export function runNpmBin(bin: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// No default for the options, so that a callback in them, such as a line
// listener or a transform, is typed by them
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
