import type { RepoProgramName } from './types/RepoProgramName'
import type { RunPkgScriptOptions } from '@bemoje/run/RunPkgScriptOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import { findRepoConfig } from './findRepoConfig'
import { getRepoPrograms } from './getRepoPrograms'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { pathOfCwdOption } from './internal/pathOfCwdOption'
import { runDlx } from '@bemoje/run/runDlx'
import { runFile } from '@bemoje/run/runFile'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/**
 * Starts a program that devkit starts, by the name it is declared by (`RepoProgramName`), as the repo says it is
 * started: the `programs` of its repo.config.ts, or else the built-in way (`getRepoPrograms`). The declared `args` go
 * before the given ones, and the function of `@bemoje/run` of its kind (`RepoProgram`) starts it, with the options
 * given: those that are right for every kind, as `runPkgScript` takes them.
 *
 * The repo is the one that the folder it runs in (`cwd`) is in. Its config is read as every command reads it: what it
 * cannot take is the built-in way, and its problems are left to the commands that print them. Outside a repo, every
 * program is started the built-in way.
 *
 * @throws {Error} As that function does: an `ExecaError` when the program fails, unless `reject: false`.
 */
export async function runRepoProgram(name: RepoProgramName, args?: readonly string[]): Promise<RunResult<{}>>
// Without a default for the options, so that a callback in them (`onLine`) is typed by them
export async function runRepoProgram<OptionsType extends RunPkgScriptOptions>(
  name: RepoProgramName,
  args?: readonly string[],
  options?: OptionsType
): Promise<RunResult<OptionsType>>
export async function runRepoProgram(
  name: RepoProgramName,
  args: readonly string[] = [],
  options: RunPkgScriptOptions = {}
): Promise<unknown> {
  const root = findRoot(pathOfCwdOption(options.cwd))
  const found = root === undefined ? undefined : await findRepoConfig(root)
  const program = getRepoPrograms(found?.config.programs)[name]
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
    case 'ts': {
      // Only a repo declares one: none is built in, so there is a root
      return await runFile(upath.join(root!, program.file), allArgs, options)
    }
  }
}

/** The root of the repo that a folder is in, if it is in one. */
function findRoot(cwd: string): string | undefined {
  try {
    return getRepoRootDirpath(upath.resolve(cwd))
  } catch {
    return undefined
  }
}
