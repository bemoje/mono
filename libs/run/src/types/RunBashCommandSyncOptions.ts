import type { RunNodeCommandSyncOptions } from './RunNodeCommandSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of `runBashCommandSync`: those of `runNodeCommandSync`, but `nodePath` and `nodeOptions`. */
export type RunBashCommandSyncOptions = Without<RunNodeCommandSyncOptions, WithoutNodeChildOptions>
