import type { Logger } from '@bemoje/node/Logger'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'

export async function listImportedBuiltinNodeDependencies(_opts: object, { logger: log }: { logger: Logger }) {
  const withNodeDeps = [] as [string, string[]][]
  const withoutNodeDeps = [] as [string, string[]][]

  const graph = await createDependencyGraph()

  graph.workspaces.forEach((ws) => {
    const deps = getWorkspaceDependencies(ws, graph).builtin

    if (deps.length) {
      withNodeDeps.push([ws.name, deps])
    } else {
      withoutNodeDeps.push([ws.name, deps])
    }
  })

  log.info('Native built-in node dependencies:')
  withNodeDeps.forEach(([name, deps]) => {
    log.log(`${name}:`, deps)
  })
  withoutNodeDeps.forEach(([name, deps]) => {
    log.log(`${name}:`, deps)
  })
}
