import type { RunProgramOptions } from '@bemoje/node/RunProgramOptions'

/** The options of `runInstall`. */
export interface RunInstallOptions extends RunProgramOptions {
  /**
   * Install from the lock file as it is, and fail when the package.json files ask for something else (`yarn install
   * --immutable`, `pnpm install --frozen-lockfile`, `npm ci`).
   */
  frozen?: boolean
}
