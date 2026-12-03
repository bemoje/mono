import type { ProgramResult } from '@bemoje/node/ProgramResult'
import type { RunPackageOptions } from './types/RunPackageOptions'
import { getPackageManager } from './getPackageManager'
import { runProgram } from '@bemoje/node/runProgram'

/**
 * Runs a package that is not installed, fetched for the run, by the package manager of the repo
 * (`getPackageManager`: `yarn dlx`, `pnpm dlx`, `npm exec`), as `runProgram` runs a program.
 *
 * @param spec - The package, with a version where it matters: `publint`, `@arethetypeswrong/cli@0.18`.
 * @throws {Error} If the package manager cannot be started (rejects). A `ProgramError` when it fails and
 * `throwOnFailure` is set.
 */
export async function runPackage(
  spec: string,
  args: readonly string[] = [],
  options: RunPackageOptions = {}
): Promise<ProgramResult> {
  const { bin, ...rest } = options
  const { program, args: callArgs } = getPackageManager(rest.cwd).package(spec, args, bin)
  return await runProgram(program, callArgs, rest)
}
