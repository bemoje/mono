import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { printReport } from '../lib/printReport'

export async function importedFilesAction(
  ctx: RunContextOf<DevkitCommands['report']['commands']['imported-files']>
) {
  const [n] = ctx.args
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
  const mostImported = [...countUniques(resolved)].slice(0, Number(n)).map(([file, count]) => {
    return { file, count }
  })
  // Text: the most imported file last, where the eye ends.
  printReport(ctx, mostImported, (files) => {
    return [...files]
      .reverse()
      .map(({ file, count }) => {
        return `${count} ${file}`
      })
      .join('\n')
  })
}
