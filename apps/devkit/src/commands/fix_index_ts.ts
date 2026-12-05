import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import { LIB_INDEX_TEST_FILE } from '../lib/LIB_INDEX_TEST_FILE'
import type { Logger } from '@bemoje/node/Logger'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { createLibIndexFiles } from '@bemoje/monorepo/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { testFileOf } from '../lib/testFileOf'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'
import upath from 'upath'

/**
 * The command `fix-index-ts`.
 *
 * @param opts.isFix - Default false: it writes, removes and stages nothing. The command passes true.
 * @throws {Error} For what breaks the rule of what a lib exports.
 * @throws {CheckFailedError} When `isFix` is false, naming that and every file it would write or remove.
 */
export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean; isFix?: boolean },
  { logger }: { logger: Logger }
) {
  const { isFix = false } = opts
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
            logger,
            { isFix }
          ),
      await outputFileIfChanged(
        workspace.absolute(upath.joinSafe(srcDir, WorkspaceEntryFile.lib)),
        indexTs,
        logger,
        { isFix }
      ),
      await outputFileIfChanged(
        workspace.absolute(upath.joinSafe(srcDir, LIB_INDEX_TEST_FILE)),
        indexTestTs,
        logger,
        { isFix }
      ),
    ]
    changedFiles.push(...changed.filter((fp) => fp !== undefined).map((fp) => upath.relative(repoRoot, fp)))

    // The test of the index was beside it, where it would now be one of the exports of the lib
    const oldIndexTest = upath.joinSafe(srcDir, testFileOf(WorkspaceEntryFile.lib))
    if (fs.existsSync(workspace.absolute(oldIndexTest))) {
      if (isFix) {
        fs.removeSync(workspace.absolute(oldIndexTest))
        logger.log(toCwdRelative(workspace.absolute(oldIndexTest)))
      }
      removedFiles.push(oldIndexTest)
    }
  }

  // Staged as paths of their own, each one an argument: nothing is staged when nothing changed. A removed file is
  // staged by `git rm --cached`, which also takes one that git never had (`git add` of it fails).
  if (isFix && opts.addToStaged && changedFiles.length) {
    runProgramSync('git', ['add', '--', ...changedFiles], { cwd: repoRoot, stdio: 'inherit' })
  }
  if (isFix && opts.addToStaged && removedFiles.length) {
    runProgramSync('git', ['rm', '--cached', '--quiet', '--ignore-unmatch', '--', ...removedFiles], {
      cwd: repoRoot,
      stdio: 'inherit',
    })
  }

  // What breaks the rule of what a lib exports, which no writing fixes: a file has to be changed, moved or renamed.
  // Everything else is written first, so the rest of the repo is as it should be.
  const rule =
    'the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)'
  allProblems.forEach((problem) => logger.error(problem.message))
  const where = allProblems.map(({ file, key }) => `${file} ${key.replace(/^exports\[(.*)\]$/, '$1')}`)
  if (!isFix) {
    const found = [
      ...changedFiles.map((file) => `${file}: to be written`),
      ...removedFiles.map((file) => `${file}: to be removed, the test of the index is in src/tests/`),
      ...where.map((problem) => `${problem}: breaks ${rule}`),
    ]
    if (found.length) {
      found.forEach((line) => logger.error(line))
      throw new CheckFailedError(`The index files of the libs are not as they should be:\n${found.join('\n')}`)
    }
  } else if (where.length) {
    throw new Error(`What breaks ${rule}: ${where.join(', ')}`)
  }
}
