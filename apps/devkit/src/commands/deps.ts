import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'

export async function depsAction(_opts: object, { logger: log }: { logger: ConsoleLike }) {
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
    const node = getWorkspaceDependencies(ws, graph).builtin
    log.info(`\n${ws.name}:`, { internal, external, node })
  }
}
