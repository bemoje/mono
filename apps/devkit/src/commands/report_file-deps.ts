import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { getImportDependencyGraph } from '@bemoje/monorepo/getImportDependencyGraph'
import { getImportDependentsGraph } from '@bemoje/monorepo/getImportDependentsGraph'
import { getImportDependentsGraphRecursive } from '@bemoje/monorepo/getImportDependentsGraphRecursive'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { printReport } from '../lib/printReport'
import { renderTree } from '@bemoje/monorepo/renderTree'
import upath from 'upath'

/**
 * `dk report file-deps <filepaths...>`: prints what the imports of the files lead to (`getImportsRecursively`) and
 * `dependents`: every file of the repo that imports one of them, directly or through other files, sorted, the given
 * files left out.
 */
export async function reportFileDepsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['file-deps']>): Promise<void> {
  const [filepaths] = args
  const graph = await createDependencyGraph()
  const result = await getImportsRecursively(filepaths, { graph })
  const root = getRepoRootDirpath()
  const given = new Set(
    filepaths.map((file) => {
      return upath.relative(root, upath.resolve(root, file))
    })
  )
  const dependentsGraph = getImportDependentsGraph(getImportDependencyGraph(graph, { includeTypeOnly: true }))
  const dependents = new Set(
    [...getImportDependentsGraphRecursive(dependentsGraph, [...given]).values()].flatMap((set) => {
      return [...set]
    })
  )
  const report = {
    ...result,
    dependents: [...dependents]
      .filter((file) => {
        return !given.has(file)
      })
      .sort(),
  }
  printReport(logger, { data: report, isJson: opts.json, toText: renderTree })
}
