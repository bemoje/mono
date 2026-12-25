import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'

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
  return [...countUniques(resolved)].slice(0, count).map(([file, times]) => {
    return { file, count: times }
  })
}
