import repo from '../../../../../repo.config.ts'
import type { ConfigProblem } from '../config/ConfigProblem'
import { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceDirpaths } from './getWorkspaceDirpaths'
import { globSync } from 'glob'
import { isRepoRootPath } from './isRepoRootPath'
import upath from 'upath'
import { workspacePatternsOf } from './workspacePatternsOf'

/**
 * The problems of the workspaces as the root package.json lists them, which the commands leave out and go on: each
 * 'workspaces' pattern that names the repo root, which `getWorkspaceDirpaths` leaves out, and each folder whose
 * package.json has no name, which `getWorkspaces` leaves out (`Workspace.read`). And each dev workspace whose
 * package.json does not say `"private": true`: it is never published. It never throws for what the files say, and is
 * empty when there are none. `platform-check` names each of them.
 */
export function getWorkspaceProblems(): ConfigProblem[] {
  const root = getRepoRootDirpath()
  const file = repo.paths.packageJson
  const patterns = workspacePatternsOf(fs.readJsonSync(upath.join(root, file)) as { workspaces?: unknown })
  const rootPatterns = patterns
    .filter((pattern) => {
      return globSync(pattern, { cwd: root, posix: true }).some((dirpath) => {
        return isRepoRootPath(dirpath)
      })
    })
    .map((pattern) => {
      return {
        file,
        key: 'workspaces',
        message: `${file}: workspaces: "${pattern}" names the repo root, which is the repo and not one of its workspaces, so it is left out. yarn makes the root a workspace by itself: the pattern changes nothing for yarn, and can be taken out.`,
      }
    })
  const read = (patterns.length ? getWorkspaceDirpaths() : []).map((dirpath) => {
    return { dirpath, workspace: Workspace.read(dirpath) }
  })
  const nameless = read.flatMap(({ dirpath, workspace }) => {
    const packageJson = `${dirpath}/${file}`
    return workspace
      ? []
      : [
          {
            file: packageJson,
            key: 'name',
            message: `${packageJson}: it has no name, so the folder is no workspace to devkit, which leaves it out. yarn and npm want a name too.`,
          },
        ]
  })
  const publicDev = read.flatMap(({ workspace }) => {
    return workspace?.kind === 'dev' && !workspace.isPrivate
      ? [
          {
            file: workspace.packageJsonPath,
            key: 'private',
            message: `${workspace.packageJsonPath}: a workspace of ${repo.kinds.dev}/ is never published, so its package.json says "private": true.`,
          },
        ]
      : []
  })
  return [...rootPatterns, ...nameless, ...publicDev]
}
