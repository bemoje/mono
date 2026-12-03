import type { ProgramResult } from '@bemoje/node/ProgramResult'
import type { RunProgramOptions } from '@bemoje/node/RunProgramOptions'
import { getPackageManager } from './getPackageManager'
import { runProgram } from '@bemoje/node/runProgram'

/**
 * Runs a script of the package.json of the folder it runs in (`cwd`), with the arguments given after it, by the package
 * manager of the repo (`getPackageManager`: `yarn run <name>`, `pnpm run <name>`, `npm run <name> --`), as
 * `runProgram` runs a program.
 *
 * @throws {Error} If the package manager cannot be started (rejects). A `ProgramError` when the script fails and
 * `throwOnFailure` is set.
 */
export async function runScript(
  name: string,
  args: readonly string[] = [],
  options: RunProgramOptions = {}
): Promise<ProgramResult> {
  const { program, args: callArgs } = getPackageManager(options.cwd).script(name, args)
  return await runProgram(program, callArgs, options)
}
