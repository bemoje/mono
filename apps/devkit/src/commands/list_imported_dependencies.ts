import type { Logger } from '@bemoje/node/Logger'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'

export async function listImportedDependenciesAction(_opts: object, { logger: log }: { logger: Logger }) {
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
    const node = getWorkspaceDependencies(ws, graph).builtin
    log.info(`\n${ws.name}:`, { internal, external, node })
  }
}
