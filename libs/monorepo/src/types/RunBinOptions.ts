import type { RunProgramOptions } from '@bemoje/node/RunProgramOptions'

/** The options of `runBin`. */
export interface RunBinOptions extends RunProgramOptions {
  /** The bin of the package to run. Default: the one named as the package, without its scope. */
  bin?: string
}
