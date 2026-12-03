import type { ProgramResult } from '@bemoje/node/runProgram'
import type { RunProgramOptions } from '@bemoje/node/runProgram'
import { getPackageManager } from './getPackageManager'
import { runProgram } from '@bemoje/node/runProgram'

/** The options of `runPackage`. */
export interface RunPackageOptions extends RunProgramOptions {
  /** The bin of the package to run. Default: the one named as the package, without its scope. */
  bin?: string
}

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
