import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getWorkspaceDependencies } from '../lib/report/getWorkspaceDependencies'
import { printReport } from '../lib/report/printReport'

/** `dk report node-deps`: prints the built-in modules of node that each workspace imports, those with any first. */
export async function reportNodeDepsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['node-deps']>): Promise<void> {
  const graph = await createDependencyGraph()
  const builtinsByWorkspace = Object.fromEntries(
    graph.workspaces.map((ws) => {
      return [ws.name, getWorkspaceDependencies(ws, graph).builtin]
    })
  )
  printReport(logger, {
    data: builtinsByWorkspace,
    isJson: opts.json,
    toText: (byWorkspace) => {
      const withBuiltins = Object.entries(byWorkspace).filter(([, builtins]) => {
        return builtins.length
      })
      const without = Object.entries(byWorkspace).filter(([, builtins]) => {
        return !builtins.length
      })
      return [
        'Native built-in node dependencies:',
        ...[...withBuiltins, ...without].map(([name, builtins]) => {
          return `${name}: ${builtins.join(', ')}`.trimEnd()
        }),
      ].join('\n')
    },
  })
}
