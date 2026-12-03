import type { ConfigProblem } from '../workspace/ConfigProblem'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { globSync } from 'glob'
import { isRepoRootPath } from '../internal/isRepoRootPath'
import upath from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * The problems of the 'workspaces' patterns of the root package.json: each pattern that names the repo root, which
 * `getWorkspaceDirpaths` leaves out. It never throws for what the patterns say, and is empty when there are none.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getWorkspacePatternProblems(root: string = getRepoRootDirpath()): ConfigProblem[] {
  const packageJson = fs.readJsonSync(upath.join(root, 'package.json')) as { workspaces?: unknown }
  return workspacePatternsOf(packageJson)
    .filter((pattern) => globSync(pattern, { cwd: root, posix: true }).some((dirpath) => isRepoRootPath(dirpath)))
    .map((pattern) => ({
      file: 'package.json',
      key: 'workspaces',
      message: `package.json: workspaces: "${pattern}" names the repo root, which is the repo and not one of its workspaces, so it is left out. yarn makes the root a workspace by itself: the pattern changes nothing for yarn, and can be taken out.`,
    }))
}
