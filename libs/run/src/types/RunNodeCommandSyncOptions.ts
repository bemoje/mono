import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/** The options of `runNodeCommandSync`: those of `runFileSync`, but `shell` and `windowsVerbatimArguments`. */
export type RunNodeCommandSyncOptions = RunFileSyncOptions & WithoutCommandLineOptions
