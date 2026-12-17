import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'

export async function importedFilesAction({
  args,
  logger: log,
}: RunContextOf<DevkitCommands['report']['commands']['imported-files']>) {
  const [n] = args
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
