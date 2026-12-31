import repo from '../../../../../repo.config.ts'

/** The paths of the repo that the work app knows, for it to import: only devkit reads the repo config. */
export const WORK_APP_PATHS = {
  scripts: repo.root.scripts,
  state: repo.root.works,
  done: repo.root.doneWorks,
  worktrees: repo.root.worktrees,
  /** Of each checkout, what git ignores and an install or a gate writes. */
  made: [repo.root.nodeModules, repo.root.cache, repo.root.dist],
  /** The directory of the work app itself. */
  workspace: repo.root.workWorkspace,
  nodeModules: repo.root.nodeModules,
  env: repo.root.env,
  gitignore: repo.root.gitignore,
  laws: repo.root.laws,
  lawBook: repo.root.lawBook,
} as const
