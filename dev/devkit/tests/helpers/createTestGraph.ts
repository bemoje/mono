import type { DependencyGraph } from '../../src/repo/graph/DependencyGraph'
import type { GraphDependency } from '../../src/repo/graph/GraphDependency'
import type { Workspace } from '../../src/repo/workspaces/Workspace'
import { findInnermostWorkspace } from '../../src/repo/workspaces/findInnermostWorkspace'

/**
 * Creates a dependency graph for tests from a compact description, without analyzing any files.
 *
 * Each module lists what it imports. An import that is the path of another module becomes a `local` or
 * `workspace` dependency. One that starts with 'node:' becomes `builtin`, one that starts with '?' becomes
 * `unresolved`, and anything else is the name of an `external` package.
 */
export function createTestGraph(
  workspaces: readonly Workspace[],
  modules: Readonly<Record<string, readonly string[]>>
): DependencyGraph {
  const findWorkspace = (path: string) => {
    return findInnermostWorkspace(path, workspaces)
  }

  const toDependency = (from: string, to: string): GraphDependency => {
    const base = { specifier: to, resolved: to, typeOnly: false }
    if (to in modules) {
      const workspace = findWorkspace(to)
      return workspace && workspace !== findWorkspace(from)
        ? { ...base, kind: 'workspace', name: workspace.name }
        : { ...base, kind: 'local' }
    }
    if (to.startsWith('node:')) {
      return { ...base, kind: 'builtin', name: to.slice('node:'.length) }
    }
    if (to.startsWith('?')) {
      return { ...base, kind: 'unresolved' }
    }
    return { ...base, kind: 'external', name: to, resolved: `node_modules/${to}/index.js` }
  }

  return {
    root: '/repo',
    workspaces,
    modules: new Map(
      Object.entries(modules).map(([path, imports]) => {
        const workspace = findWorkspace(path)
        const dependencies = imports.map((to) => {
          return toDependency(path, to)
        })
        return [path, { path, ...(workspace && { workspace }), dependencies }]
      })
    ),
  }
}
