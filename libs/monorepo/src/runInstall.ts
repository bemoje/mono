import type { ProgramResult } from '@bemoje/node/ProgramResult'
import type { RunInstallOptions } from './types/RunInstallOptions'
import { getPackageManager } from './getPackageManager'
import { runProgram } from '@bemoje/node/runProgram'

/**
 * Installs what the package.json files of the repo ask for, by the package manager of the repo (`getPackageManager`),
 * in the folder it runs in (`cwd`), as `runProgram` runs a program.
 *
 * @throws {Error} If the package manager cannot be started (rejects). A `ProgramError` when it fails and
 * `throwOnFailure` is set.
 */
export async function runInstall(options: RunInstallOptions = {}): Promise<ProgramResult> {
  const { frozen, ...rest } = options
  const { program, args } = getPackageManager(rest.cwd).install({ frozen })
  return await runProgram(program, args, rest)
}
