import type { RepoConfig } from './defineRepoConfig'

/**
 * The names of the config files that a repo.config.ts declares, by what they configure, from the config alone: for
 * each key, those of the root (paths from the root) and those of a workspace (paths from a workspace's folder), each
 * once. Each ignore file is one of the root under its key, and what every repo devkit serves has is added: the root
 * package.json (`package`) and repo.config.ts (`repo`). All the names as one list: `getConfigFileNames`; the real paths,
 * with a workspace's for each workspace: `getRepoConfigFiles`.
 */
export function getConfigFileNamesByKey(
  config: RepoConfig
): Record<string, { root: string[]; workspace: string[] }> {
  const byKey: Record<string, { root: string[]; workspace: string[] }> = {}
  const add = (where: 'root' | 'workspace', key: string, names: readonly string[]) => {
    byKey[key] ??= { root: [], workspace: [] }
    byKey[key][where] = [...new Set([...byKey[key][where], ...names])]
  }
  add('root', 'package', ['package.json'])
  add('root', 'repo', ['repo.config.ts'])
  for (const [key, names] of Object.entries(config.configFiles.root)) {
    add('root', key, names ?? [])
  }
  for (const [key, name] of Object.entries(config.ignoreFiles)) {
    add('root', key, [name])
  }
  for (const [key, names] of Object.entries(config.configFiles.workspace)) {
    add('workspace', key, names ?? [])
  }
  return byKey
}
