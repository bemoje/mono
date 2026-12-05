import type { PackageManagerName } from './types/PackageManagerName'
import { runNpm } from '@bemoje/run/runNpm'
import { runPnpm } from '@bemoje/run/runPnpm'
import { runYarn } from '@bemoje/run/runYarn'

/** The function of `@bemoje/run` that starts each package manager, by its name: the one of a `ProgramCall`. */
export const RUN_FUNCTION_OF_PACKAGE_MANAGER: Readonly<Record<PackageManagerName, typeof runNpm>> = {
  npm: runNpm,
  yarn: runYarn,
  pnpm: runPnpm,
}
