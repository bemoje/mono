import type { ImportsRecursivelyResult } from '../../repo/graph/ImportsRecursivelyResult'
import { getDependencyGraphFull } from '../../repo/graph/getDependencyGraphFull'
import { getImportDependencyGraph } from '../../repo/graph/getImportDependencyGraph'
import { getImportDependentsGraph } from '../../repo/graph/getImportDependentsGraph'
import { getImportDependentsGraphRecursive } from '../../repo/graph/getImportDependentsGraphRecursive'
import { getImportsRecursively } from '../../repo/graph/getImportsRecursively'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'
import memoizee from 'memoizee'

const getDependencyGraphFullMemoized = memoizee(getDependencyGraphFull, {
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
  const graph = await getDependencyGraphFullMemoized()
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
