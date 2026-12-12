import type { DependencySummary } from './types/DependencySummary'
import type { GraphDependency } from './types/GraphDependency'
import type { GraphModule } from './types/GraphModule'

/**
 * Lists the names of everything the given modules import directly, grouped by kind.
 */
export function summarizeDependencies(modules: GraphModule[]): DependencySummary {
  const dependencies = modules.flatMap((module) => {
    return module.dependencies
  })
  return {
    builtin: namesOf(dependencies, 'builtin'),
    external: namesOf(dependencies, 'external'),
    typeOnly: namesOf(dependencies, 'external').filter((name) => {
      return dependencies.every((dep) => {
        return dep.kind !== 'external' || dep.name !== name || dep.typeOnly
      })
    }),
    internal: namesOf(dependencies, 'workspace'),
  }
}

function namesOf(dependencies: GraphDependency[], kind: GraphDependency['kind']): string[] {
  const names = dependencies
    .filter((dep) => {
      return dep.kind === kind
    })
    .map((dep) => {
      return dep.name!
    })
  return [...new Set(names)].sort()
}
