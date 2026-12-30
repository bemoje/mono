import type { RunNodeCommandSyncOptions } from './RunNodeCommandSyncOptions'
import type { Without } from '../internal/Without'

/**
 * The options of a synchronous run of the script of this process: those of a synchronous run of node code, but the
 * path of node: the node is that of this process.
 */
export type RunSelfSyncOptions = Without<
  RunNodeCommandSyncOptions,
  {
    /** @deprecated Not taken: the node is that of this process. */
    nodePath?: never
  }
>
