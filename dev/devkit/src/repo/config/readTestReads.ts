import type { ConfigProblem } from './ConfigProblem'
import { expandGlobs } from '../files/expandGlobs'
import fs from 'node:fs'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { parseReadsComments } from './parseReadsComments'

/**
 * The tests that read files of the repo while they run without importing them, each with globs from the root of the
 * files it reads: the `// @reads` lines of each test file. A test without such a line is left
 * out. The import graph gets an edge from the test to each file the globs name, so that a change in one of them
 * runs that test, and no other. Read when a run starts.
 *
 * What git ignores is left out of each declaration, and so are the test files, but from a declaration of the whole
 * repo (`**\/*`): an edge to another test carries on to all that test reads, as an import does, where a test that
 * reads a file reads its text alone.
 *
 * @returns With the problems of the `@reads` lines that cannot be taken as they are, which the
 * caller prints: it never throws for what a line says.
 */
export async function readTestReads(
  /** Globs from the root of the test files, the ones that exclude among them. */
  testFiles: readonly string[],
  /** Globs that exclude the test files. */
  notTests: readonly string[],
  /** Globs that exclude what git ignores. */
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
