import type { Logger } from '@mono/cli'
import { createDependencyGraph } from '@mono/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@mono/monorepo/getWorkspaceDependencies'

export async function listImportedDependenciesAction(_opts: object, { logger: log }: { logger: Logger }) {
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
    const node = getWorkspaceDependencies(ws, graph).builtin
    log.info(`\n${ws.name}:`, { internal, external, node })
  }
}
