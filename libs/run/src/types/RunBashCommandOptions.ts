import type { RunNodeCommandOptions } from './RunNodeCommandOptions'
import type { Without } from '../internal/Without'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/** The options of a run of bash code: those of a run of node code, but the path of node and its options. */
export type RunBashCommandOptions = Without<RunNodeCommandOptions, WithoutNodeChildOptions>
