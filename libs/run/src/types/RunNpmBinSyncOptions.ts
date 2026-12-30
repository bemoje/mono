import type { RunFileSyncOptions } from './RunFileSyncOptions'

/**
 * The options of a synchronous run of the bin of an installed package: those of a synchronous run of a file, and the
 * package of the bin.
 */
export type RunNpmBinSyncOptions = RunFileSyncOptions & {
  /** The package of the bin: by default the one named as the bin. */
  of?: string
}
