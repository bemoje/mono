import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import fs from 'node:fs'
import { parseReadsComments } from '@bemoje/monorepo/parseReadsComments'
import upath from 'upath'

/**
 * The tests that read files of the repo while they run without importing them, each with globs from the root of the
 * files it reads: the `// @reads` lines of each test file (`parseReadsComments`). A test without such a line is left
 * out. `createImportGraph` adds an edge from the test to each file the globs name, so that a change in one of them
 * runs that test, and no other. Read when a run starts (`loadRepoGlobs`).
 *
 * What git ignores is left out of each declaration, and so are the test files, but from a declaration of the whole
 * repo (`**\/*`): an edge to another test carries on to all that test reads, as an import does, where a test that
 * reads a file reads its text alone.
 *
 * @param testFiles - Globs from the root of the test files, the ones that exclude among them.
 * @param notTests - Globs that exclude the test files.
 * @param gitIgnored - Globs that exclude what git ignores.
 * @throws {Error} When a test has an `@reads` line that cannot be read, naming the test.
 */
export async function readTestReads(
  root: string,
  testFiles: readonly string[],
  notTests: readonly string[],
  gitIgnored: readonly string[]
): Promise<Record<string, string[]>> {
  const testReads: Record<string, string[]> = {}
  for (const testFile of await expandGlobs(testFiles, { root })) {
    let globs: string[]
    try {
      globs = parseReadsComments(fs.readFileSync(upath.join(root, testFile), 'utf8'))
    } catch (error) {
      throw new Error(`${testFile}: ${(error as Error).message}`, { cause: error })
    }
    if (globs.length > 0) {
      testReads[testFile] = [...globs, ...(globs.includes('**/*') ? [] : notTests), ...gitIgnored]
    }
  }
  return testReads
}
