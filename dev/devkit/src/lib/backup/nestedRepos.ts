import type { NestedRepo } from './NestedRepo'
import { PLAYGROUND_SRC } from '../../repo/workspaces/PLAYGROUND_SRC'
import repo from '../../../../../repo.config.ts'
import { runTsFile } from '../work-app/runTsFile'

/** The nested repos that are backed up. */
export const nestedRepos: readonly NestedRepo[] = [
  {
    name: 'the playground',
    directory: PLAYGROUND_SRC,
    message: 'play',
  },
  {
    name: repo.root.works,
    directory: repo.root.works,
    message: 'work',
    // Git holds a copy of the database: the work app, which owns it, makes it
    prepare: (): Promise<unknown> => {
      return runTsFile(repo.root.workApp, ['backup-database'])
    },
  },
]
