import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'

export async function nodeDepsAction({
  logger: log,
}: RunContextOf<DevkitCommands['report']['commands']['node-deps']>) {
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
