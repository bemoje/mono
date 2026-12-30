import repo from '../../../../../repo.config.ts'
import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import type { LibIndexFiles } from '../../repo/exports/LibIndexFiles'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { createLibIndexFiles } from '../../repo/exports/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../../repo/workspaces/getLibWorkspaces'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { outputFileIfChanged } from './outputFileIfChanged'
import { testFileOf } from './testFileOf'
import upath from 'upath'

/**
 * Writes the index of every lib, its test, and the exports of its package.json, as the public files of the lib make
 * them: the job of the cleanup. Each file written is given to the callback, as a path from the root, lib by lib. What
 * breaks the rule of what a lib exports, which no writing fixes, is returned: everything else is written first.
 */
export async function writeLibIndexFiles({
  onWritten,
}: {
  onWritten: (file: string) => void
}): Promise<ConfigProblem[]> {
  const problems: ConfigProblem[] = []
  for (const workspace of getLibWorkspaces()) {
    const files = createLibIndexFiles(workspace)
    problems.push(...files.problems)
    for (const file of await writeIndexFiles(workspace, files)) {
      onWritten(file)
    }
  }
  return problems
}

// Writes the index files of a lib that are not as they should be, and returns
// them, from the root
async function writeIndexFiles(
  workspace: Workspace,
  { indexTs, indexTestTs, exports }: LibIndexFiles
): Promise<string[]> {
  // Every file of the lib also gets an entry in the exports of its manifest,
  // under its own name, so that it can be imported by itself, as a subpath of
  // the package. The manifest is written only when the entries differ:
  // JSON.stringify does not lay the file out the way prettier does.
  const pkgPath = workspace.absolute(workspace.packageJsonPath)
  const wsDirpath = workspace.absolute(workspace.path)
  const pkg = await fs.readJson(pkgPath)
  const srcDir = workspace.srcDir
  const changed = [
    JSON.stringify(pkg.exports) === JSON.stringify(exports)
      ? undefined
      : await outputFileIfChanged(wsDirpath, pkgPath, `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`),
    await outputFileIfChanged(
      wsDirpath,
      workspace.absolute(upath.joinSafe(srcDir, repo.workspace.entry.lib)),
      indexTs
    ),
    await outputFileIfChanged(
      wsDirpath,
      workspace.absolute(upath.joinSafe(workspace.testsDir, testFileOf(repo.workspace.entry.lib))),
      indexTestTs
    ),
  ]
  return changed
    .filter((fp) => {
      return fp !== undefined
    })
    .map((fp) => {
      return upath.relative(getRepoRootDirpath(), fp)
    })
}
