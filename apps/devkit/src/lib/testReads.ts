import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import fs from 'node:fs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { parseReadsComments } from '@bemoje/monorepo/parseReadsComments'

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
 * @returns With the problems of the `@reads` lines that cannot be taken as they are (`parseReadsComments`), which the
 * caller prints: it never throws for what a line says.
 */
export async function readTestReads(
  testFiles: readonly string[],
  notTests: readonly string[],
  gitIgnored: readonly string[]
): Promise<{ testReads: Record<string, string[]>; problems: ConfigProblem[] }> {
  const testReads: Record<string, string[]> = {}
  const problems: ConfigProblem[] = []
  for (const testFile of await expandGlobs(testFiles, { root: getRepoRootDirpath() })) {
    const parsed = parseReadsComments(fs.readFileSync(testFile, 'utf8'), testFile)
    problems.push(...parsed.problems)
    const { globs } = parsed
    if (globs.length > 0) {
      testReads[testFile] = [...globs, ...(globs.includes('**/*') ? [] : notTests), ...gitIgnored]
    }
  }
  return { testReads, problems }
}
