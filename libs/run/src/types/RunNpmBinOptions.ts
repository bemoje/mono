import type { RunFileOptions } from './RunFileOptions'

/**
 * The options of a run of the bin of an installed package: those of a run of a file, and the package of the bin.
 */
export type RunNpmBinOptions = RunFileOptions & {
  /** The package of the bin: by default the one named as the bin. */
  of?: string
}
