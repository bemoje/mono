import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { getWorkspaceDependencies } from '@bemoje/monorepo/getWorkspaceDependencies'
import { printReport } from '../lib/printReport'
import { renderTree } from '@bemoje/monorepo/renderTree'

/**
 * `dk report pkg-deps [workspaces...]`: prints, per workspace, what it depends on (`internal`, `external`, `node`) and
 * the workspaces that depend on it, directly or through others (`dependents`), sorted. Dependents are found over all
 * workspaces, also when only some are printed. Exits with 1 for a workspace that is not found.
 */
export async function reportPkgDepsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['pkg-deps']>): Promise<void> {
  const [names] = args
  const selected = (names ?? []).map((name) => {
    return { name, found: findWorkspace(name) }
  })
  const unknown = selected.filter(({ found }) => {
    return !found
  })
  if (unknown.length) {
    logger.error(
      `Not a workspace: ${unknown
        .map(({ name }) => {
          return name
        })
        .join(', ')}.`
    )
    process.exitCode = 1
    return
  }
  const graph = await createDependencyGraph()
  const dependents = new Map<string, string[]>()
  for (const ws of graph.workspaces) {
    for (const name of getWorkspaceDependencies(ws, graph, { recursive: true }).internal) {
      dependents.set(name, [...(dependents.get(name) ?? []), ws.name])
    }
  }
  const printed = names?.length
    ? graph.workspaces.filter((ws) => {
        return selected.some(({ found }) => {
          return found?.name === ws.name
        })
      })
    : graph.workspaces
  const report = Object.fromEntries(
    printed.map((ws) => {
      const { internal, external } = getWorkspaceDependencies(ws, graph, { recursive: true })
      const node = getWorkspaceDependencies(ws, graph).builtin
      return [ws.name, { internal, external, node, dependents: (dependents.get(ws.name) ?? []).sort() }]
    })
  )
  printReport(logger, { data: report, isJson: opts.json, toText: renderTree })
}
