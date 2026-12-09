import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/** The options of `runNodeCommandSync`: those of `runFileSync`, but `shell` and `windowsVerbatimArguments`. */
export type RunNodeCommandSyncOptions = Without<RunFileSyncOptions, WithoutCommandLineOptions>
