import type { ImportsRecursivelyResult } from '@bemoje/monorepo/ImportsRecursivelyResult'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getImportDependencyGraph } from '@bemoje/monorepo/getImportDependencyGraph'
import { getImportDependentsGraph } from '@bemoje/monorepo/getImportDependentsGraph'
import { getImportDependentsGraphRecursive } from '@bemoje/monorepo/getImportDependentsGraphRecursive'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'
import memoizee from 'memoizee'

const createDependencyGraphMemoized = memoizee(createDependencyGraph, {
  promise: true,
  normalizer: (args) => {
    return JSON.stringify(args)
  },
})

/**
 * What the imports of the files lead to (`getImportsRecursively`), and `dependents`: every file of the repo that
 * imports one of them, directly or through other files, type-only imports and tests too, sorted, the given files left
 * out.
 *
 * @param filepaths - Files of one workspace, paths from the repo root.
 */
export async function createFileDepsReport(
  filepaths: string[]
): Promise<ImportsRecursivelyResult & { dependents: string[] }> {
  const graph = await createDependencyGraphMemoized()
  const result = await getImportsRecursively(filepaths, { graph })
  const root = getRepoRootDirpath()
  const given = new Set(
    filepaths.map((file) => {
      return upath.relative(root, upath.resolve(root, file))
    })
  )
  const dependentsGraph = getImportDependentsGraph(getImportDependencyGraph(graph, { includeTypeOnly: true }))
  const dependents = new Set(
    [...getImportDependentsGraphRecursive(dependentsGraph, [...given]).values()].flatMap((set) => {
      return [...set]
    })
  )
  return {
    ...result,
    dependents: [...dependents]
      .filter((file) => {
        return !given.has(file)
      })
      .sort(),
  }
}
