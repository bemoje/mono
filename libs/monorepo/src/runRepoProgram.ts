import type { RepoProgram } from './types/RepoProgram'
import type { RunPkgScriptOptions } from '@bemoje/run/RunPkgScriptOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import repo from '../../../repo.config.ts'
import { runDlx } from '@bemoje/run/runDlx'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'

/**
 * Starts a program that devkit starts, by its name, as the `programs` of repo.config.ts say (`RepoProgram`): the
 * declared `args` go before the given ones, and the function of `@bemoje/run` of its kind starts it, with the options
 * given: those that are right for every kind, as `runPkgScript` takes them.
 *
 * @throws {Error} As that function does: an `ExecaError` when the program fails, unless `reject: false`.
 */
export async function runRepoProgram(
  name: keyof typeof repo.programs,
  args?: readonly string[]
): Promise<RunResult<{}>>
// Without a default for the options, so that a callback in them (`onLine`) is typed by them
export async function runRepoProgram<OptionsType extends RunPkgScriptOptions>(
  name: keyof typeof repo.programs,
  args?: readonly string[],
  options?: OptionsType
): Promise<RunResult<OptionsType>>
export async function runRepoProgram(
  name: keyof typeof repo.programs,
  args: readonly string[] = [],
  options: RunPkgScriptOptions = {}
): Promise<unknown> {
  const program: RepoProgram = repo.programs[name]
  const allArgs = [...(program.args ?? []), ...args]
  switch (program.run) {
    case 'program': {
      return await runProgram(program.command ?? name, allArgs, options)
    }
    case 'bin': {
      return await runNpmBin(name, allArgs, { ...options, of: program.package ?? name })
    }
    case 'package': {
      return await runDlx(program.package ?? name, allArgs, { ...options, bin: name })
    }
  }
}
