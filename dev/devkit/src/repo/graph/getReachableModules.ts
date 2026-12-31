import type { DependencyGraph } from './DependencyGraph'
import type { DependencyKind } from './DependencyKind'
import type { GraphModule } from './GraphModule'

/**
 * Returns the given modules and every module they import, directly or through other modules, in the order they
 * are discovered. Each module is returned once.
 */
export function getReachableModules(
  graph: DependencyGraph,
  /** The paths of the modules to start from, relative to the repo root. */
  entries: readonly string[],
  /**
   * The kinds of dependency to follow. Defaults to both. `['local']` stays within the workspaces of the
   * entries.
   */
  follow: readonly DependencyKind[] = ['local', 'workspace']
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
