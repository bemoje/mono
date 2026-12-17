import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'

export async function depsAction({ logger: log }: RunContextOf<DevkitCommands['report']['commands']['deps']>) {
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
    const node = getWorkspaceDependencies(ws, graph).builtin
    log.info(`\n${ws.name}:`, { internal, external, node })
  }
}
