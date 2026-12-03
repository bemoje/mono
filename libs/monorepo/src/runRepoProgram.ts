import type { ProgramResult } from '@bemoje/node/ProgramResult'
import type { RepoProgramName } from './types/RepoProgramName'
import type { RunProgramOptions } from '@bemoje/node/RunProgramOptions'
import { findRepoConfig } from './findRepoConfig'
import { getRepoPrograms } from './getRepoPrograms'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runBin } from './runBin'
import { runPackage } from './runPackage'
import { runProgram } from '@bemoje/node/runProgram'
import { runTs } from '@bemoje/node/runTs'
import upath from 'upath'

/**
 * Starts a program that devkit starts, by the name it is declared by (`RepoProgramName`), as the repo says it is
 * started: the `programs` of its repo.config.ts, or else the built-in way (`getRepoPrograms`). The declared `args` go
 * before the given ones, and the launcher of its kind runs it (`RepoProgram`), as `runProgram` runs a program.
 *
 * The repo is the one that the folder it runs in (`cwd`) is in. Its config is read as every command reads it: what it
 * cannot take is the built-in way, and its problems are left to the commands that print them. Outside a repo, every
 * program is started the built-in way.
 *
 * @throws {Error} If the program cannot be started (rejects). A `ProgramError` when it fails and `throwOnFailure` is
 * set.
 */
export async function runRepoProgram(
  name: RepoProgramName,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): Promise<ProgramResult> {
  const root = findRoot(options.cwd)
  const found = root === undefined ? undefined : await findRepoConfig(root)
  const program = getRepoPrograms(found?.config.programs)[name]
  const allArgs = [...(program.args ?? []), ...args]
  switch (program.run) {
    case 'program': {
      return await runProgram(program.command ?? name, allArgs, options)
    }
    case 'bin': {
      return await runBin(program.package ?? name, allArgs, { ...options, bin: name })
    }
    case 'package': {
      return await runPackage(program.package ?? name, allArgs, { ...options, bin: name })
    }
    case 'ts': {
      // Only a repo declares one: none is built in, so there is a root
      return await runTs(upath.join(root!, program.file), allArgs, options)
    }
  }
}

/** The root of the repo that a folder is in, if it is in one. */
function findRoot(cwd: string = process.cwd()): string | undefined {
  try {
    return getRepoRootDirpath(upath.resolve(cwd))
  } catch {
    return undefined
  }
}
