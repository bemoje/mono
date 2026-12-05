import type { RunProgramOptions } from './RunProgramOptions'
import type { SyncOptions } from 'execa'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of `runCmdCommandSync`: those of `runBashCommandSync`, and `ctrlC: 'parent'`: cmd code keeps a console of
 * its own unless `ctrlC` asks for the child.
 */
export type RunCmdCommandSyncOptions = SyncOptions &
  Pick<RunProgramOptions, 'ctrlC'> & { onLine?: never; node?: never } & WithoutCommandLineOptions &
  WithoutNodeChildOptions
