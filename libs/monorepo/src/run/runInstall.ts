import type { ProgramResult } from '@bemoje/node/runProgram'
import type { RunProgramOptions } from '@bemoje/node/runProgram'
import { getPackageManager } from './getPackageManager'
import { runProgram } from '@bemoje/node/runProgram'

/** The options of `runInstall`. */
export interface RunInstallOptions extends RunProgramOptions {
  /**
   * Install from the lock file as it is, and fail when the package.json files ask for something else (`yarn install
   * --immutable`, `pnpm install --frozen-lockfile`, `npm ci`).
   */
  frozen?: boolean
}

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
