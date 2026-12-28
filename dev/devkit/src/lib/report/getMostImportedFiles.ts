import { countValues } from '@bemoje/iter/countValues'
import { createDependencyGraph } from '../../repo/graph/createDependencyGraph'
import { sort } from '@bemoje/iter/sort'

/** The `count` files of the repo that are imported most, each with how often, the most imported first. */
export async function getMostImportedFiles(count: number): Promise<{ file: string; count: number }[]> {
  const graph = await createDependencyGraph()
  const resolved = [...graph.modules.values()].flatMap((module) => {
    return module.dependencies
      .filter((dep) => {
        return dep.kind !== 'builtin' && dep.kind !== 'unresolved'
      })
      .map((dep) => {
        return dep.resolved
      })
  })
  const mostImportedFirst = sort(countValues(resolved), (a, b) => {
    return b - a
  })
  return [...mostImportedFirst].slice(0, count).map(([file, times]) => {
    return { file, count: times }
  })
}
