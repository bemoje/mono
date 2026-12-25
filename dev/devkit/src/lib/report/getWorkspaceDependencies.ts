import type { DependencyGraph } from '../../repo/graph/DependencyGraph'
import type { DependencySummary } from '../../repo/graph/DependencySummary'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { getReachableModules } from '../../repo/graph/getReachableModules'
import { getWorkspaceModules } from '../../repo/graph/getWorkspaceModules'
import { isTestFile } from '../../repo/files/isTestFile'
import { summarizeDependencies } from '../../repo/graph/summarizeDependencies'

/**
 * Lists what the source files of a workspace depend on: node built-ins, packages and other workspaces.
 * Test files are not counted.
 *
 * @param workspace - The workspace.
 * @param graph - A dependency graph that covers the workspace, see `createDependencyGraph`.
 * @param options.recursive - Whether to also count what the imported files of other workspaces depend on,
 * and so on. Defaults to false: only what the workspace's own files import.
 */
export function getWorkspaceDependencies(
  workspace: Workspace,
  graph: DependencyGraph,
  options: { recursive?: boolean } = {}
): DependencySummary {
  const own = getWorkspaceModules(workspace, graph).filter((module) => {
    return !isTestFile(module.path)
  })
  if (!options.recursive) {
    return summarizeDependencies(own)
  }
  const summary = summarizeDependencies(
    getReachableModules(
      graph,
      own.map((module) => {
        return module.path
      })
    )
  )
  return {
    ...summary,
    internal: summary.internal.filter((name) => {
      return name !== workspace.name
    }),
  }
}
