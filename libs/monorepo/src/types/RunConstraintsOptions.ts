import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'

/**
 * The options of `runConstraints`: those of a package manager's function of `@bemoje/run`, and `fix`: write to the
 * package.json files what the rules can set (`yarn constraints --fix`), and fail for what is left.
 */
export type RunConstraintsOptions = RunPackageManagerOptions & { fix?: boolean }
