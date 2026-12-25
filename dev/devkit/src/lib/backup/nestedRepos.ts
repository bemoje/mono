import type { NestedRepo } from './NestedRepo'
import repo from '../../../../../repo.config.ts'
import { runTsFile } from '../work-app/runTsFile'
import upath from 'upath'

/** The nested repos that are backed up. */
export const nestedRepos: readonly NestedRepo[] = [
  {
    name: 'the playground',
    folder: upath.join(repo.kinds.dev, 'playground', repo.workspace.src),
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
