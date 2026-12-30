import repo from '../../../../../repo.config.ts'

/** The files that decide the result of every test beside those of the tags the repo config names for it. */
export const TEST_CONFIG_PATHS: readonly string[] = [
  repo.paths.gitignore,
  repo.paths.repoConfig,
  repo.paths.packageJson,
  repo.paths.lockfile,
]
