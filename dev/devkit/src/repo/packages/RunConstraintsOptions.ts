import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'

/**
 * The options of a check of the constraints: those of a run of a package manager, and whether to fix: write to the
 * package.json files what the rules can set (`yarn constraints --fix`), and fail for what is left.
 */
export type RunConstraintsOptions = RunPackageManagerOptions & { fix?: boolean }
