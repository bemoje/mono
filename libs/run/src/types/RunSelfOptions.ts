import type { RunNodeCommandOptions } from './RunNodeCommandOptions'
import type { Without } from '../internal/Without'

/** The options of `runSelf`: those of `runNodeCommand`, but `nodePath`: the node is that of this process. */
export type RunSelfOptions = Without<
  RunNodeCommandOptions,
  {
    /** @deprecated Not taken: the node is that of this process. */
    nodePath?: never
  }
>
