import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'

/**
 * The options of `runInstall`: those of a package manager's function of `@bemoje/run`, and `frozen`: install from the
 * lock file as it is, and fail when the package.json files ask for something else (`yarn install --immutable`, `pnpm
 * install --frozen-lockfile`, `npm ci`).
 */
export type RunInstallOptions = RunPackageManagerOptions & { frozen?: boolean }
