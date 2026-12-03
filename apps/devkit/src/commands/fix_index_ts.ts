import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import { LIB_INDEX_TEST_FILE } from '../lib/LIB_INDEX_TEST_FILE'
import type { Logger } from '@bemoje/node/Logger'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { createLibIndexFiles } from '@bemoje/monorepo/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { runGitSync } from '@bemoje/node/runGitSync'
import { testFileOf } from '../lib/testFileOf'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'
import upath from 'upath'

export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const repoRoot = getRepoRootDirpath()
  const libs = getLibWorkspaces(repoRoot)
    .filter((workspace) => !dirnames.length || dirnames.includes(upath.basename(workspace.path)))
    .filter((workspace) => !opts.ignore?.includes(upath.basename(workspace.path)))

  const changedFiles: string[] = []
  const removedFiles: string[] = []
  const allProblems: ConfigProblem[] = []
  for (const workspace of libs) {
    const { indexTs, indexTestTs, exports, problems } = createLibIndexFiles(workspace)
    allProblems.push(...problems)

    // Every file of the lib also gets an entry in the `exports` of its package.json, under its own name, so that it
    // can be imported by itself ('@bemoje/object/entriesOf'). The package.json is written only when the entries
    // differ: JSON.stringify does not lay the file out the way prettier does.
    const pkgPath = workspace.packageJsonPath
    const pkg = await fs.readJson(workspace.absolute(pkgPath))
    const srcDir = workspace.srcDir
    const changed = [
      JSON.stringify(pkg.exports) === JSON.stringify(exports)
        ? undefined
        : await outputFileIfChanged(
            workspace.absolute(pkgPath),
            `${JSON.stringify({ ...pkg, exports }, null, 2)}\n`,
            logger
          ),
      await outputFileIfChanged(
        workspace.absolute(upath.joinSafe(srcDir, WorkspaceEntryFile.lib)),
        indexTs,
        logger
      ),
      await outputFileIfChanged(
        workspace.absolute(upath.joinSafe(srcDir, LIB_INDEX_TEST_FILE)),
        indexTestTs,
        logger
      ),
    ]
    changedFiles.push(...changed.filter((fp) => fp !== undefined).map((fp) => upath.relative(repoRoot, fp)))

    // The test of the index was beside it, where it would now be one of the exports of the lib
    const oldIndexTest = upath.joinSafe(srcDir, testFileOf(WorkspaceEntryFile.lib))
    if (fs.existsSync(workspace.absolute(oldIndexTest))) {
      fs.removeSync(workspace.absolute(oldIndexTest))
      logger.log(toCwdRelative(workspace.absolute(oldIndexTest)))
      removedFiles.push(oldIndexTest)
    }
  }

  // Staged as paths of their own, each one an argument: nothing is staged when nothing changed. A removed file is
  // staged by `git rm --cached`, which also takes one that git never had (`git add` of it fails).
  if (opts.addToStaged && changedFiles.length) {
    runGitSync(['add', '--', ...changedFiles], { cwd: repoRoot, stdio: 'inherit' })
  }
  if (opts.addToStaged && removedFiles.length) {
    runGitSync(['rm', '--cached', '--quiet', '--ignore-unmatch', '--', ...removedFiles], {
      cwd: repoRoot,
      stdio: 'inherit',
    })
  }

  // What breaks the rule of what a lib exports, which no writing fixes: a file has to be changed, moved or renamed.
  // Everything else is written first, so the rest of the repo is as it should be.
  if (allProblems.length) {
    allProblems.forEach((problem) => logger.error(problem.message))
    const where = allProblems.map(({ file, key }) => `${file} ${key.replace(/^exports\[(.*)\]$/, '$1')}`)
    throw new Error(
      `What breaks the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/): ${where.join(', ')}`
    )
  }
}
