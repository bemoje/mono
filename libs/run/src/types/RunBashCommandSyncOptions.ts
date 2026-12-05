import type { RunNodeCommandSyncOptions } from './RunNodeCommandSyncOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of `runBashCommandSync`: those of `runNodeCommandSync`, but `nodePath` and `nodeOptions`. */
export type RunBashCommandSyncOptions = RunNodeCommandSyncOptions & WithoutNodeChildOptions
