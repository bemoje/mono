import type { RunNodeCommandSyncOptions } from './RunNodeCommandSyncOptions'
import type { Without } from '../internal/Without'

/** The options of `runSelfSync`: those of `runNodeCommandSync`, but `nodePath`: the node is that of this process. */
export type RunSelfSyncOptions = Without<
  RunNodeCommandSyncOptions,
  {
    /** @deprecated Not taken: the node is that of this process. */
    nodePath?: never
  }
>
