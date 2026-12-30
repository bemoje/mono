import type { NestedRepo } from './NestedRepo'
import { PLAYGROUND_SRC } from '../../repo/workspaces/PLAYGROUND_SRC'
import { runTsFile } from '../work-app/runTsFile'

/** The nested repos that are backed up. */
export const nestedRepos: readonly NestedRepo[] = [
  {
    name: 'the playground',
    folder: PLAYGROUND_SRC,
    message: 'play',
  },
  {
    name: '.work',
    folder: '.work',
    message: 'work',
    // Git holds a copy of the database: the work app, which owns it, makes it
    prepare: () => {
      return runTsFile('dev/work/src/main.ts', ['backup-database'])
    },
  },
]
