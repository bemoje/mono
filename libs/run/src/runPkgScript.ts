import type { ExecaOptionsOfRun } from './internal/ExecaOptionsOfRun'
import type { ResultPromise } from 'execa'
import type { RunPkgScriptOptions } from './types/RunPkgScriptOptions'
import { callPackageManagerToRunScript } from './internal/callPackageManagerToRunScript'
import { startChildAsRunDoes } from './internal/startChildAsRunDoes'

/**
 * Starts a script of the package.json, with `args` as its own, by the package manager of the repo of cwd (yarn, pnpm
 * or npm, by the `packageManager` field or the lock file), as `runProgram` starts a program.
 *
 * @example
 * ```ts
 * await runPkgScript('build', ['--watch'])
 * ```
 */
export function runPkgScript(script: string, args?: readonly string[]): ResultPromise<ExecaOptionsOfRun<{}>>
// Without a default for the options, so that a callback in them (`onLine`, `verbose`, a transform) is typed by them
export function runPkgScript<OptionsType extends RunPkgScriptOptions>(
  script: string,
  args?: readonly string[],
  options?: OptionsType
): ResultPromise<ExecaOptionsOfRun<OptionsType>>
export function runPkgScript(
  script: string,
  args: readonly string[] = [],
  options: RunPkgScriptOptions = {}
): unknown {
  return startChildAsRunDoes(options, (execaOptions) => {
    return callPackageManagerToRunScript(script, args, execaOptions)
  })
}
