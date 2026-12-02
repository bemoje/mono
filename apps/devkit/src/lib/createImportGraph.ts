import type { ImportGraph } from '@bemoje/tasks/ImportGraph'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'

/**
 * What each file of the repo imports of the repo, for the tasks that follow imports (`'related'`): a map from a file
 * to the files it imports directly, in its own workspace and in others, imports of types too (ESLint reads the types),
 * as paths from the root with forward slashes. Made with `createDependencyGraph`, the tests included, from the `src`
 * folder of every workspace. A package, a built-in or an import that does not resolve is left out.
 *
 * @param root - The repo root.
 */
export async function createImportGraph(root: string): Promise<ImportGraph> {
  const graph = await createDependencyGraph({ root, includeTests: true })
  return new Map(
    [...graph.modules].map(([file, { dependencies }]) => [
      file,
      dependencies.filter(({ kind }) => kind === 'local' || kind === 'workspace').map(({ resolved }) => resolved),
    ])
  )
}
