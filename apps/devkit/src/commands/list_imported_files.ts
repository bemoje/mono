import type { Logger } from '@bemoje/node/createLogger'
import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'

export async function listImportedFilesAction(n = '5000', _opts: unknown, { logger: log }: { logger: Logger }) {
  const graph = await createDependencyGraph()
  const resolved = [...graph.modules.values()].flatMap((module) =>
    module.dependencies
      .filter((dep) => dep.kind !== 'builtin' && dep.kind !== 'unresolved')
      .map((dep) => dep.resolved)
  )
  // The n most imported files, printed with the most imported one last.
  const res = countUniques(resolved).entriesArray().slice(0, Number(n)).reverse()
  res.forEach(([v, c]) => log.info(c, v))
}
