import type { RunFileSyncOptions } from './RunFileSyncOptions'
import type { Without } from '../internal/Without'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'

/**
 * The options of a synchronous run of node code: those of a synchronous run of a file, but a shell and verbatim
 * arguments.
 */
export type RunNodeCommandSyncOptions = Without<RunFileSyncOptions, WithoutCommandLineOptions>
