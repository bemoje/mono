import type { DependencySummary } from '../../repo/graph/DependencySummary'
import { createDependencyGraph } from '../../repo/graph/createDependencyGraph'
import { getWorkspaceDependencies } from './getWorkspaceDependencies'
import { getOrCreate } from '@bemoje/object/getOrCreate'

/**
 * Per workspace, what it depends on (`internal` and `external`, followed through the repo; `node`, its own) and the
 * workspaces that depend on it, directly or through others (`dependents`), sorted. Dependents are found over all
 * workspaces, also when only some are reported.
 *
 * @param names - The package names of the workspaces to report. Default: every workspace.
 */
export async function createPkgDepsReport(
  names?: readonly string[]
): Promise<
  Record<
    string,
    Pick<DependencySummary, 'internal' | 'external'> & { node: DependencySummary['builtin']; dependents: string[] }
  >
> {
  const graph = await createDependencyGraph()
  const dependents = new Map<string, string[]>()
  for (const ws of graph.workspaces) {
    for (const name of getWorkspaceDependencies(ws, graph, { recursive: true }).internal) {
      getOrCreate(dependents, name, () => {
        return []
      }).push(ws.name)
    }
  }
  const reported = names
    ? graph.workspaces.filter((ws) => {
        return names.includes(ws.name)
      })
    : graph.workspaces
  return Object.fromEntries(
    reported.map((ws) => {
      const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
      const node = getWorkspaceDependencies(ws, graph).builtin
      return [ws.name, { internal, external, node, dependents: (dependents.get(ws.name) ?? []).sort() }]
    })
  )
}
