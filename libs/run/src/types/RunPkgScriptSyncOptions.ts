import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of a synchronous run of a script of the package.json: those of a synchronous run of a file, but the
 * path of node and its options.
 */
export type RunPkgScriptSyncOptions = Without<RunFileSyncOptions, WithoutNodeChildOptions>
