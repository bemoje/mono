import type { RepoConfig } from './defineRepoConfig'
import fs from 'node:fs'
import { getWorkspaceDirpaths } from '../util/getWorkspaceDirpaths'
import upath from 'upath'

/**
 * Every config file of a repo, by what it configures, as paths from the root (no glob): the `configFiles` of its
 * repo.config.ts, the root's as they are and a workspace's for each workspace that has the file (the `workspaces` of
 * the root package.json, `getWorkspaceDirpaths`); each ignore file under its key; and what every repo devkit serves
 * has, the root package.json (`package`) and repo.config.ts (`repo`). All of them as one list:
 * `Object.values(getRepoConfigFiles(root, config)).flat()`.
 *
 * @param root - The repo root.
 */
export function getRepoConfigFiles(root: string, config: RepoConfig): Record<string, string[]> {
  const byKey: Record<string, string[]> = { package: ['package.json'], repo: ['repo.config.ts'] }
  const add = (key: string, files: readonly string[]) => {
    byKey[key] = [...new Set([...(byKey[key] ?? []), ...files])]
  }
  for (const [key, files] of Object.entries(config.configFiles.root)) {
    add(key, files ?? [])
  }
  const workspaces = getWorkspaceDirpaths(root)
  for (const [key, names] of Object.entries(config.configFiles.workspace)) {
    add(
      key,
      workspaces.flatMap((dirpath) =>
        (names ?? []).map((name) => `${dirpath}/${name}`).filter((file) => fs.existsSync(upath.join(root, file)))
      )
    )
  }
  for (const [key, file] of Object.entries(config.ignoreFiles)) {
    add(key, [file])
  }
  return byKey
}
