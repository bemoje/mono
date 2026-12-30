import type { RunNodeCommandOptions } from './RunNodeCommandOptions'
import type { Without } from '../internal/Without'

/**
 * The options of a run of the script of this process: those of a run of node code, but the path of node: the node is
 * that of this process.
 */
export type RunSelfOptions = Without<
  RunNodeCommandOptions,
  {
    /** @deprecated Not taken: the node is that of this process. */
    nodePath?: never
  }
>
