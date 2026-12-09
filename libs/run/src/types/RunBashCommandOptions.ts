import type { RunNodeCommandOptions } from './RunNodeCommandOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of `runBashCommand`: those of `runNodeCommand`, but `nodePath` and `nodeOptions`. */
export type RunBashCommandOptions = Without<RunNodeCommandOptions, WithoutNodeChildOptions>
