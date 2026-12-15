import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { LIB_INDEX_TEST_FILE } from '../lib/LIB_INDEX_TEST_FILE'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { createLibIndexFiles } from '@bemoje/monorepo/createLibIndexFiles'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { testFileOf } from '../lib/testFileOf'
import upath from 'upath'

/**
 * Writes the src/index.ts and src/tests/index.test.ts of every lib, and the `exports` of its package.json, as the files
 * directly in its src/ and src/types/ make them, and removes the old src/index.test.ts: the job of `dk cleanup`. It names
 * each file it writes or removes, from the root.
 *
 * @param opts.isFix - When false, it writes and removes nothing.
 * @throws {Error} For what breaks the rule of what a lib exports.
 * @throws {CheckFailedError} When `isFix` is false, naming that and every file it would write or remove.
 */
export async function fixIndexTs({ isFix }: { readonly isFix: boolean }, { logger }: { logger: ConsoleLike }) {
  const repoRoot = getRepoRootDirpath()
  const libs = getLibWorkspaces(repoRoot)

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
            {
              isFix,
            }
          ),
      await outputFileIfChanged(workspace.absolute(upath.joinSafe(srcDir, WorkspaceEntryFile.lib)), indexTs, {
        isFix,
      }),
      await outputFileIfChanged(workspace.absolute(upath.joinSafe(srcDir, LIB_INDEX_TEST_FILE)), indexTestTs, {
        isFix,
      }),
    ]
    const written = changed
      .filter((fp) => {
        return fp !== undefined
      })
      .map((fp) => {
        return upath.relative(repoRoot, fp)
      })
    changedFiles.push(...written)

    // The test of the index was beside it, where it would now be one of the exports of the lib
    const oldIndexTest = upath.joinSafe(srcDir, testFileOf(WorkspaceEntryFile.lib))
    const isOldIndexTestThere = fs.existsSync(workspace.absolute(oldIndexTest))
    if (isOldIndexTestThere) {
      removedFiles.push(oldIndexTest)
    }
    if (isFix) {
      written.forEach((file) => {
        return logger.log(file)
      })
      if (isOldIndexTestThere) {
        fs.removeSync(workspace.absolute(oldIndexTest))
        logger.log(`${oldIndexTest}: removed`)
      }
    }
  }

  // What breaks the rule of what a lib exports, which no writing fixes: a file has to be changed, moved or renamed.
  // Everything else is written first, so the rest of the repo is as it should be.
  const rule =
    'the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)'
  allProblems.forEach((problem) => {
    return logger.error(problem.message)
  })
  const where = allProblems.map(({ file, key }) => {
    return `${file} ${key.replace(/^exports\[(.*)\]$/, '$1')}`
  })
  if (!isFix) {
    const found = [
      ...changedFiles.map((file) => {
        return `${file}: to be written`
      }),
      ...removedFiles.map((file) => {
        return `${file}: to be removed, the test of the index is in src/tests/`
      }),
      ...where.map((problem) => {
        return `${problem}: breaks ${rule}`
      }),
    ]
    if (found.length) {
      found.forEach((line) => {
        return logger.error(line)
      })
      throw new CheckFailedError(`The index files of the libs are not as they should be:\n${found.join('\n')}`)
    }
  } else if (where.length) {
    throw new Error(`What breaks ${rule}: ${where.join(', ')}`)
  }
}
