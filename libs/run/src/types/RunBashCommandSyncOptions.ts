import type { RunNodeCommandSyncOptions } from './RunNodeCommandSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of a synchronous run of bash code: those of a synchronous run of node code, but the path of node and
 * its options.
 */
export type RunBashCommandSyncOptions = Without<RunNodeCommandSyncOptions, WithoutNodeChildOptions>
