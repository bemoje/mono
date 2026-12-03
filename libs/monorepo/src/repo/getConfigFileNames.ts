import type { RepoConfig } from './defineRepoConfig'
import { getConfigFileNamesByKey } from './getConfigFileNamesByKey'

/**
 * The names of every config file that a repo.config.ts declares, each once, from the config alone: those of the root
 * (paths from the root), then those of a workspace (paths from a workspace's folder), as `getConfigFileNamesByKey`
 * gives them, the ignore files and the root package.json and repo.config.ts with them. For the real paths, with the
 * workspace ones for each workspace: `getRepoConfigFiles`.
 */
export function getConfigFileNames(config: RepoConfig): string[] {
  const byKey = Object.values(getConfigFileNamesByKey(config))
  return [...new Set([...byKey.flatMap(({ root }) => root), ...byKey.flatMap(({ workspace }) => workspace)])]
}
