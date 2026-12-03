import type { ImportGraph } from '@bemoje/tasks/ImportGraph'
import { TEST_READS } from './testReads'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'

/**
 * What each file of the repo imports of the repo, for the tasks that follow imports (`'related'`): a map from a file
 * to the files it imports directly, in its own workspace and in others, imports of types too (ESLint reads the types),
 * as paths from the root with forward slashes. Made with `createDependencyGraph`, the tests included, from the `src`
 * folder of every workspace. A package, a built-in or an import that does not resolve is left out.
 *
 * A test that reads files while it runs without importing them is given an edge to each of them too, as `testReads`
 * declares them, so that a change in one of them runs that test.
 *
 * @param root - The repo root.
 * @param testReads - The tests that read files without importing them, and globs of those files. Default:
 * `TEST_READS`.
 */
export async function createImportGraph(
  root: string,
  testReads: Readonly<Record<string, readonly string[]>> = TEST_READS
): Promise<ImportGraph> {
  const graph = await createDependencyGraph({ root, includeTests: true })
  const importGraph = new Map(
    [...graph.modules].map(([file, { dependencies }]) => [
      file,
      dependencies.filter(({ kind }) => kind === 'local' || kind === 'workspace').map(({ resolved }) => resolved),
    ])
  )
  for (const [testFile, globs] of Object.entries(testReads)) {
    const imported = importGraph.get(testFile) ?? []
    const read = (await expandGlobs(globs, { root })).filter((file) => file !== testFile)
    importGraph.set(testFile, [...new Set([...imported, ...read])])
  }
  return importGraph
}
