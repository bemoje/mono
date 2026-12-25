import type { DependencyGraph } from '@bemoje/monorepo/DependencyGraph'
import type { DependencySummary } from '@bemoje/monorepo/DependencySummary'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { getReachableModules } from '@bemoje/monorepo/getReachableModules'
import { getWorkspaceModules } from '@bemoje/monorepo/getWorkspaceModules'
import { isTestFile } from '@bemoje/monorepo/isTestFile'
import { summarizeDependencies } from '@bemoje/monorepo/summarizeDependencies'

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
