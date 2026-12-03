import type { RepoConfig } from './defineRepoConfig'
import { RepoRootFile } from './RepoRootFile'

/**
 * The names of the config files that a repo.config.ts declares, by what they configure, from the config alone: for
 * each key, those of the root (paths from the root) and those of a workspace (paths from a workspace's folder), each
 * once. What every repo devkit serves has is added: the root package.json (`package`) and repo.config.ts (`repo`).
 * The real paths, with a workspace's for each workspace: `getRepoConfigFiles`.
 */
export function getConfigFileNamesByKey(
  config: RepoConfig
): Record<string, { root: string[]; workspace: string[] }> {
  const byKey: Record<string, { root: string[]; workspace: string[] }> = {}
  const add = (where: 'root' | 'workspace', key: string, names: readonly string[]) => {
    byKey[key] ??= { root: [], workspace: [] }
    byKey[key][where] = [...new Set([...byKey[key][where], ...names])]
  }
  add('root', 'package', [RepoRootFile.packageJson])
  add('root', 'repo', [RepoRootFile.repoConfig])
  for (const [key, names] of Object.entries(config.configFiles.root)) {
    add('root', key, names ?? [])
  }
  for (const [key, names] of Object.entries(config.configFiles.workspace)) {
    add('workspace', key, names ?? [])
  }
  return byKey
}
