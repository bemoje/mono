import type { RunFileOptions } from './RunFileOptions'
import type { Without } from '../internal/Without'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/** The options of `runNodeCommand`: those of `runFile`, but `shell` and `windowsVerbatimArguments`. */
export type RunNodeCommandOptions = Without<RunFileOptions, WithoutCommandLineOptions>
