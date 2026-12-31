import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'

/**
 * The options of an install: those of a run of a package manager, and whether it is frozen: install from the lock file
 * as it is, and fail when the package.json files ask for something else (`yarn install --immutable`, `pnpm install
 * --frozen-lockfile`, `npm ci`); and whether what the cache holds is checked against the registry
 * (`yarn install --check-cache`).
 */
export type RunInstallOptions = RunPackageManagerOptions & { frozen?: boolean; checkCache?: boolean }
