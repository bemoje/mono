import repo from '../../../../../repo.config.ts'

/** The directories of the root that the work app reads and writes, for it to import: only devkit reads the repo config. */
export const WORK_APP_DIRECTORIES = {
  scripts: repo.root.scripts,
  state: repo.root.works,
  done: repo.root.doneWorks,
  worktrees: repo.root.worktrees,
} as const
