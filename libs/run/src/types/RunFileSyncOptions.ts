import type { RunProgramSyncOptions } from './RunProgramSyncOptions'
import type { Without } from '../internal/Without'

/**
 * The options of a synchronous run of a file: those of a synchronous run of a program, but the choice of node, which
 * the file makes.
 */
export type RunFileSyncOptions = Without<
  RunProgramSyncOptions,
  {
    /** @deprecated Not taken: run decides by the file whether node starts it. */
    node?: never
  }
>
