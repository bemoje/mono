import type { RunFileOptions } from './RunFileOptions'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/** The options of `runNodeCommand`: those of `runFile`, but `shell` and `windowsVerbatimArguments`. */
export type RunNodeCommandOptions = RunFileOptions & WithoutCommandLineOptions
