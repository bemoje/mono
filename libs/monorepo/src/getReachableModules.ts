import type { DependencyGraph } from './types/DependencyGraph'
import type { DependencyKind } from './types/DependencyKind'
import type { GraphModule } from './types/GraphModule'

/**
 * Returns the given modules and every module they import, directly or through other modules, in the order they
 * are discovered. Each module is returned once.
 *
 * @param graph - The dependency graph.
 * @param entries - The paths of the modules to start from, relative to the repo root.
 * @param follow - The kinds of dependency to follow. Defaults to both `local` and `workspace`. Pass `['local']`
 * to stay within the workspaces of the entries.
 */
export function getReachableModules(
  graph: DependencyGraph,
  entries: string[],
  follow: DependencyKind[] = ['local', 'workspace']
): GraphModule[] {
  const reached = new Map<string, GraphModule>()
  const stack = entries.toReversed()

  while (stack.length) {
    const path = stack.pop()!
    const module = graph.modules.get(path)
    if (!module || reached.has(path)) {
      continue
    }
    reached.set(path, module)
    const next = module.dependencies
      .filter((dep) => {
        return follow.includes(dep.kind)
      })
      .map((dep) => {
        return dep.resolved
      })
    stack.push(...next.toReversed())
  }

  return [...reached.values()]
}
