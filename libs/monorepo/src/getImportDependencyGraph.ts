import type { DependencyGraph } from './types/DependencyGraph'

/**
 * What each file imports of the repo, as paths from the root: its local and workspace imports, not the imports of
 * types only unless `includeTypeOnly` is set.
 */
export function getImportDependencyGraph(
  graph: DependencyGraph,
  options: { includeTypeOnly?: boolean } = {}
): Map<string, string[]> {
  return new Map(
    [...graph.modules].map(([file, { dependencies }]) => {
      return [
        file,
        dependencies
          .filter(({ kind, typeOnly }) => {
            return (kind === 'local' || kind === 'workspace') && (options.includeTypeOnly || !typeOnly)
          })
          .map(({ resolved }) => {
            return resolved
          }),
      ]
    })
  )
}
