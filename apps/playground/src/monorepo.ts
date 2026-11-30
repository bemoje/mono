import { createDependencyGraph } from '@mono/monorepo'
import { getWorkspaceDependencies } from '@mono/monorepo'

const graph = await createDependencyGraph()

console.log(
  Object.fromEntries(
    graph.workspaces.map((ws) => [ws.name, getWorkspaceDependencies(ws, graph, { recursive: true })])
  )
)
