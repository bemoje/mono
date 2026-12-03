import type { RunOptions } from '@bemoje/run/RunOptions'

/**
 * The options of `runInstall`: those of `run`, and `frozen`: install from the lock file as it is, and fail when the
 * package.json files ask for something else (`yarn install --immutable`, `pnpm install --frozen-lockfile`, `npm ci`).
 */
export type RunInstallOptions = RunOptions & { frozen?: boolean }
