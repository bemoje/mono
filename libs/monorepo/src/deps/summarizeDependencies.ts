import type { GraphDependency } from './DependencyGraph'
import type { GraphModule } from './DependencyGraph'

/**
 * The names of what a set of modules depends on, each sorted and without duplicates.
 */
export interface DependencySummary {
  /** Node built-in modules, without the 'node:' prefix. */
  builtin: string[]
  /** Package names of dependencies in node_modules. */
  external: string[]
  /** Package names of other workspaces of the repo. */
  internal: string[]
}

/**
 * Lists the names of everything the given modules import directly, grouped by kind.
 */
export function summarizeDependencies(modules: GraphModule[]): DependencySummary {
  const dependencies = modules.flatMap((module) => module.dependencies)
  return {
    builtin: namesOf(dependencies, 'builtin'),
    external: namesOf(dependencies, 'external'),
    internal: namesOf(dependencies, 'workspace'),
  }
}

function namesOf(dependencies: GraphDependency[], kind: GraphDependency['kind']): string[] {
  const names = dependencies.filter((dep) => dep.kind === kind).map((dep) => dep.name!)
  return [...new Set(names)].sort()
}
