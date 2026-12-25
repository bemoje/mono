import { expandGlobs } from '../../repo/files/expandGlobs'
import { getDependencyGraphFull } from '../../repo/graph/getDependencyGraphFull'
import { getImportDependencyGraph } from '../../repo/graph/getImportDependencyGraph'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { isTestFile } from '../../repo/files/isTestFile'
import { repoGlobsOf } from '../../repo/config/repoGlobsOf'

/**
 * What each file of the repo imports of the repo, for the selection of the tests a change affects: the import graph of
 * `getImportDependencyGraph` over `getDependencyGraphFull` (the imports of types left out), with the edges of files that
 * a test reads without importing them:
 *
 * - each test that declares what it reads (`// @reads`, `testReads`) has an edge to each of those files;
 * - each test has an edge to each file that decides the result of every test (`tests.config` of the repo globs:
 * vitest.config.ts, the tsconfig files, the root package.json, the lock file, repo.config.ts), so that a change in one of
 * them selects every test.
 *
 * All as paths from the root with forward slashes.
 *
 * @param testReads - The tests that read files without importing them, and globs of those files. Default: what the
 * tests declare, read when the run started (`repoGlobsOf().testReads`).
 * @param testConfigGlobs - Globs of the files that decide the result of every test. Default: `repoGlobsOf().tests.config`.
 */
export async function createImportGraph(
  testReads: Readonly<Record<string, readonly string[]>> = repoGlobsOf().testReads,
  testConfigGlobs: readonly string[] = repoGlobsOf().tests.config
): Promise<Map<string, string[]>> {
  const root = getRepoRootDirpath()
  const importGraph = getImportDependencyGraph(await getDependencyGraphFull())
  for (const [testFile, globs] of Object.entries(testReads)) {
    const read = await expandGlobs(globs, { root })
    addEdges(importGraph, testFile, read)
  }
  const testConfigFiles = await expandGlobs(testConfigGlobs, { root })
  for (const file of [...importGraph.keys()].filter(isTestFile)) {
    addEdges(importGraph, file, testConfigFiles)
  }
  return importGraph
}

/** Adds an edge from the file to each of the files, but to itself. */
function addEdges(importGraph: Map<string, string[]>, file: string, files: readonly string[]): void {
  const imported = importGraph.get(file) ?? []
  importGraph.set(file, [
    ...new Set([
      ...imported,
      ...files.filter((other) => {
        return other !== file
      }),
    ]),
  ])
}
