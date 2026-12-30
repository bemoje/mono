import repo from '../../../../../repo.config.ts'

/** The folders of the root that the work app reads and writes, for it to import: only devkit reads the repo config. */
export const WORK_APP_FOLDERS = {
  scripts: repo.root.scripts,
  state: repo.root.works,
  done: repo.root.doneWorks,
} as const
