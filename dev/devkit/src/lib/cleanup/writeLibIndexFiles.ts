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
 * Writes the src/index.ts and src/tests/index.test.ts of every lib, and the `exports` of its package.json, as the files
 * directly in its src/ and src/types/ make them, and removes the old src/index.test.ts: the job of `dk cleanup`. Each
 * file is given, from the root, to `onWritten` or `onRemoved`, lib by lib. What breaks the rule of what a lib exports,
 * which no writing fixes, is returned: everything else is written first.
 */
export async function writeLibIndexFiles({
  onWritten,
  onRemoved,
}: {
  onWritten: (file: string) => void
  onRemoved: (file: string) => void
}): Promise<ConfigProblem[]> {
  const problems: ConfigProblem[] = []
  for (const workspace of getLibWorkspaces()) {
    const files = createLibIndexFiles(workspace)
    problems.push(...files.problems)
    for (const file of await writeIndexFiles(workspace, files)) {
      onWritten(file)
    }
    const oldIndexTest = removeOldIndexTest(workspace)
    if (oldIndexTest) {
      onRemoved(oldIndexTest)
    }
  }
  return problems
}

/** Writes the index files of a lib that are not as they should be, and returns them, from the root. */
async function writeIndexFiles(
  workspace: Workspace,
  { indexTs, indexTestTs, exports }: LibIndexFiles
): Promise<string[]> {
  // Every file of the lib also gets an entry in the `exports` of its package.json, under its own name, so that it
  // can be imported by itself ('@bemoje/object/entriesOf'). The package.json is written only when the entries
  // differ: JSON.stringify does not lay the file out the way prettier does.
  const pkgPath = workspace.absolute(workspace.packageJsonPath)
  const pkg = await fs.readJson(pkgPath)
  const srcDir = workspace.srcDir
  const changed = [
    JSON.stringify(pkg.exports) === JSON.stringify(exports)
      ? undefined
      : await outputFileIfChanged(pkgPath, `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`),
    await outputFileIfChanged(workspace.absolute(upath.joinSafe(srcDir, repo.workspace.entry.lib)), indexTs),
    await outputFileIfChanged(
      workspace.absolute(
        upath.joinSafe(srcDir, `${repo.workspace.tests}/${testFileOf(repo.workspace.entry.lib)}`)
      ),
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

/** Removes the test of the index beside it, where it would now be one of the exports of the lib, and returns it. */
function removeOldIndexTest(workspace: Workspace): string | undefined {
  const oldIndexTest = upath.joinSafe(workspace.srcDir, testFileOf(repo.workspace.entry.lib))
  if (!fs.existsSync(workspace.absolute(oldIndexTest))) {
    return undefined
  }
  fs.removeSync(workspace.absolute(oldIndexTest))
  return oldIndexTest
}
