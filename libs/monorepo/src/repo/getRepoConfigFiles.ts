import type { RepoConfig } from './defineRepoConfig'
import fs from 'node:fs'
import { getConfigFileNamesByKey } from './getConfigFileNamesByKey'
import { getWorkspaceDirpaths } from '../util/getWorkspaceDirpaths'
import upath from 'upath'

/**
 * Every config file of a repo, by what it configures, as paths from the root (no glob): the names of
 * `getConfigFileNamesByKey`, those of the root as they are, and those of a workspace for each workspace that has the
 * file (the `workspaces` of the root package.json, `getWorkspaceDirpaths`). With them the ignore files, each under its
 * key, and what every repo devkit serves has, the root package.json (`package`) and repo.config.ts (`repo`). All of
 * them as one list: `Object.values(getRepoConfigFiles(root, config)).flat()`.
 *
 * @param root - The repo root.
 */
export function getRepoConfigFiles(root: string, config: RepoConfig): Record<string, string[]> {
  const workspaces = getWorkspaceDirpaths(root)
  return Object.fromEntries(
    Object.entries(getConfigFileNamesByKey(config)).map(([key, names]) => [
      key,
      [
        ...new Set([
          ...names.root,
          ...workspaces.flatMap((dirpath) =>
            names.workspace
              .map((name) => `${dirpath}/${name}`)
              .filter((file) => fs.existsSync(upath.join(root, file)))
          ),
        ]),
      ],
    ])
  )
}
