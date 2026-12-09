import type { RunProgramOptions } from './RunProgramOptions'
import type { RunProgramSyncOptions } from './RunProgramSyncOptions'
import type { SyncOptions } from 'execa'
import type { Without } from '../internal/Without'
import type { WithoutCommandLineOptions } from '../internal/WithoutCommandLineOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of `runCmdCommandSync`: those of `runBashCommandSync`, and `ctrlC: 'parent'`: cmd code keeps a console of
 * its own unless `ctrlC` asks for the child.
 */
export type RunCmdCommandSyncOptions = Pick<RunProgramOptions, 'ctrlC'> &
  Pick<RunProgramSyncOptions, 'onLine' | 'background'> &
  Without<
    SyncOptions,
    WithoutCommandLineOptions &
      WithoutNodeChildOptions & {
        /** @deprecated Not taken: cmd code is not started by node. */
        node?: never
      }
  >
