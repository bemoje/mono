import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { countUniques } from '@bemoje/map/countUniques'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { printReport } from '../lib/printReport'

/** `dk report imported-files [n]`: prints the `n` files of the repo that are imported most, each with how often. */
export async function reportImportedFilesAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['imported-files']>): Promise<void> {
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
  const mostImported = [...countUniques(resolved)].slice(0, Number(n)).map(([file, count]) => {
    return { file, count }
  })
  // Text: the most imported file last, where the eye ends.
  printReport(logger, {
    data: mostImported,
    isJson: opts.json,
    toText: (files) => {
      return [...files]
        .reverse()
        .map(({ file, count }) => {
          return `${count} ${file}`
        })
        .join('\n')
    },
  })
}
