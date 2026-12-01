import { createDependencyGraph } from '@bemoje/monorepo'
import { getWorkspaceDependencies } from '@bemoje/monorepo'

const graph = await createDependencyGraph()

console.log(
  Object.fromEntries(
    graph.workspaces.map((ws) => [ws.name, getWorkspaceDependencies(ws, graph, { recursive: true })])
  )
)
