import type { ConfigProblem } from './types/ConfigProblem'
import { RepoRootFile } from './RepoRootFile'
import { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceDirpaths } from './getWorkspaceDirpaths'
import { globSync } from 'glob'
import { isRepoRootPath } from './internal/isRepoRootPath'
import upath from 'upath'
import { workspacePatternsOf } from './internal/workspacePatternsOf'

/**
 * The problems of the workspaces as the root package.json lists them, which the commands leave out and go on: each
 * 'workspaces' pattern that names the repo root, which `getWorkspaceDirpaths` leaves out, and each folder whose
 * package.json has no name, which `getWorkspaces` leaves out (`Workspace.read`). It never throws for what the files
 * say, and is empty when there are none. `platform-check` names each of them.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getWorkspaceProblems(root: string = getRepoRootDirpath()): ConfigProblem[] {
  const file = RepoRootFile.packageJson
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
  const nameless = (patterns.length ? getWorkspaceDirpaths(root) : [])
    .filter((dirpath) => {
      return !Workspace.read(dirpath, root)
    })
    .map((dirpath) => {
      const packageJson = `${dirpath}/${file}`
      return {
        file: packageJson,
        key: 'name',
        message: `${packageJson}: it has no name, so the folder is no workspace to devkit, which leaves it out. yarn and npm want a name too.`,
      }
    })
  return [...rootPatterns, ...nameless]
}
