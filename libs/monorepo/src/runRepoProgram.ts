import type { RepoProgram } from './types/RepoProgram'
import type { RepoProgramName } from './types/RepoProgramName'
import type { RunOptions } from '@bemoje/run/RunOptions'
import type { RunResult } from '@bemoje/run/RunResult'
import type { RunTarget } from '@bemoje/run/RunTarget'
import { findRepoConfig } from './findRepoConfig'
import { getRepoPrograms } from './getRepoPrograms'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { pathOfCwdOption } from './internal/pathOfCwdOption'
import { run } from '@bemoje/run/run'
import upath from 'upath'

/**
 * Starts a program that devkit starts, by the name it is declared by (`RepoProgramName`), as the repo says it is
 * started: the `programs` of its repo.config.ts, or else the built-in way (`getRepoPrograms`). The declared `args` go
 * before the given ones, and `run` starts it by the target of its kind (`RepoProgram`), with the options given.
 *
 * The repo is the one that the folder it runs in (`cwd`) is in. Its config is read as every command reads it: what it
 * cannot take is the built-in way, and its problems are left to the commands that print them. Outside a repo, every
 * program is started the built-in way.
 *
 * @throws {Error} As `run` does: an `ExecaError` when the program fails, unless `reject: false`.
 */
export async function runRepoProgram(name: RepoProgramName, args?: readonly string[]): Promise<RunResult<{}>>
// Without a default for the options, so that a callback in them (`onLine`) is typed by them
export async function runRepoProgram<OptionsType extends RunOptions>(
  name: RepoProgramName,
  args?: readonly string[],
  options?: OptionsType
): Promise<RunResult<OptionsType>>
export async function runRepoProgram(
  name: RepoProgramName,
  args: readonly string[] = [],
  options: RunOptions = {}
): Promise<unknown> {
  const root = findRoot(pathOfCwdOption(options.cwd))
  const found = root === undefined ? undefined : await findRepoConfig(root)
  const program = getRepoPrograms(found?.config.programs)[name]
  return await run(toRunTarget(name, program, root), [...(program.args ?? []), ...args], options)
}

/** The root of the repo that a folder is in, if it is in one. */
function findRoot(cwd: string): string | undefined {
  try {
    return getRepoRootDirpath(upath.resolve(cwd))
  } catch {
    return undefined
  }
}

/** What `run` starts for a program of the repo, by its kind. */
function toRunTarget(name: RepoProgramName, program: RepoProgram, root: string | undefined): RunTarget {
  switch (program.run) {
    case 'program': {
      return program.command ?? name
    }
    case 'bin': {
      return { bin: name, of: program.package ?? name }
    }
    case 'package': {
      return { dlx: program.package ?? name, bin: name }
    }
    case 'ts': {
      // Only a repo declares one: none is built in, so there is a root
      return { file: upath.join(root!, program.file) }
    }
  }
}
