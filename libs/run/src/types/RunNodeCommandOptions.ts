import type { RunFileOptions } from './RunFileOptions'
import type { Without } from '../internal/Without'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/** The options of a run of node code: those of a run of a file, but a shell and verbatim arguments. */
export type RunNodeCommandOptions = Without<RunFileOptions, WithoutCommandLineOptions>
