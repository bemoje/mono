import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'

export async function importedFilesAction(n = '5000', _opts: unknown, { logger: log }: { logger: ConsoleLike }) {
  const graph = await createDependencyGraph()
  const resolved = [...graph.modules.values()].flatMap((module) => {
    return module.dependencies
      .filter((dep) => {
        return dep.kind !== 'builtin' && dep.kind !== 'unresolved'
      })
      .map((dep) => {
        return dep.resolved
      })
  })
  // The n most imported files, printed with the most imported one last.
  const res = [...countUniques(resolved)].slice(0, Number(n)).reverse()
  res.forEach(([v, c]) => {
    return log.info(c, v)
  })
}
