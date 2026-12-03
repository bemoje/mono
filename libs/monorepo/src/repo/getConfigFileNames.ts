import type { RepoConfig } from './defineRepoConfig'

/**
 * The names of every config file that a repo.config.ts declares, each once, from the config alone: those of the root
 * (paths from the root), those of a workspace (paths from a workspace's folder), the ignore files, and the root
 * package.json and repo.config.ts, which every repo devkit serves has. For the real paths, with the workspace ones for
 * each workspace: `getRepoConfigFiles`.
 */
export function getConfigFileNames(config: RepoConfig): string[] {
  const { root, workspace } = config.configFiles
  return [
    ...new Set([
      'package.json',
      'repo.config.ts',
      ...Object.values(root).flatMap((names) => names ?? []),
      ...Object.values(config.ignoreFiles),
      ...Object.values(workspace).flatMap((names) => names ?? []),
    ]),
  ]
}
