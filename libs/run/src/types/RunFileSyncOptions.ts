import type { RunProgramSyncOptions } from './RunProgramSyncOptions'
import type { Without } from '../internal/Without'

/** The options of `runFileSync`: those of `runProgramSync`, but `node`, which is run's to set by the file. */
export type RunFileSyncOptions = Without<
  RunProgramSyncOptions,
  {
    /** @deprecated Not taken: run decides by the file whether node starts it. */
    node?: never
  }
>
