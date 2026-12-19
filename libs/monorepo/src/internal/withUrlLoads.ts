import type { DependencyGraph } from '../types/DependencyGraph'
import { getFileUrlLoads } from './getFileUrlLoads'
import upath from 'upath'

/**
 * The graph with an edge from each file to the file of the graph that it loads by `new URL('<path>', import.meta.url)`
 * (`getFileUrlLoads`), as an import would be. The given graph is not changed.
 */
export function withUrlLoads(graph: DependencyGraph): DependencyGraph {
  const modules = new Map(graph.modules)
  for (const [path, module] of graph.modules) {
    const loaded = getFileUrlLoads(upath.join(graph.root, path)).flatMap((specifier) => {
      const resolved = upath.join(upath.dirname(path), specifier)
      const target = graph.modules.get(resolved)
      if (!target) {
        return []
      }
      const base = { specifier, resolved, typeOnly: false, circular: false }
      return [
        target.workspace && target.workspace !== module.workspace
          ? { ...base, kind: 'workspace' as const, name: target.workspace.name }
          : { ...base, kind: 'local' as const },
      ]
    })
    if (loaded.length) {
      modules.set(path, { ...module, dependencies: [...module.dependencies, ...loaded] })
    }
  }
  return { ...graph, modules }
}
