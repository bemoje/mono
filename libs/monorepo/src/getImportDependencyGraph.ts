import type { DependencyGraph } from './types/DependencyGraph'

/**
 * What each file imports of the repo, as paths from the root: its local and workspace imports, not the imports of
 * types only.
 */
export function getImportDependencyGraph(graph: DependencyGraph): Map<string, string[]> {
  return new Map(
    [...graph.modules].map(([file, { dependencies }]) => {
      return [
        file,
        dependencies
          .filter(({ kind, typeOnly }) => {
            return (kind === 'local' || kind === 'workspace') && !typeOnly
          })
          .map(({ resolved }) => {
            return resolved
          }),
      ]
    })
  )
}
