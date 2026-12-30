import { exampleFilesOfRepo } from './exampleFilesOfRepo'
import { expandGlobs } from '../../repo/files/expandGlobs'
import { getChangedFilesSinceBaseCommit } from '../test/getChangedFilesSinceBaseCommit'
import { getDependencyGraphFull } from '../../repo/graph/getDependencyGraphFull'
import { getFilesDependentOn } from '../../repo/graph/getFilesDependentOn'
import { getImportDependencyGraph } from '../../repo/graph/getImportDependencyGraph'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/**
 * The example files that a change since the base commit reaches: all of them
 * when it is one of the files that decide every test, or when there is no base
 * commit.
 */
export async function getExamplesDependentOnChangesSinceBaseCommit(): Promise<string[]> {
  const examples = await exampleFilesOfRepo()
  const changed = await getChangedFilesSinceBaseCommit()
  if (!changed || (await decideEveryExample(changed))) {
    return examples
  }
  const reached = new Set(getFilesDependentOn(changed, await importsWithExamples(examples)))
  return examples.filter((file) => {
    return reached.has(file)
  })
}

async function importsWithExamples(examples: readonly string[]): Promise<Map<string, string[]>> {
  const graph = await getDependencyGraphFull({ includeExamples: true })
  const imports = getImportDependencyGraph(graph)
  // The example of a type imports what it shows as a type only
  const importsOfTypesToo = getImportDependencyGraph(graph, { includeTypeOnly: true })
  for (const file of examples) {
    imports.set(file, importsOfTypesToo.get(file) ?? [])
  }
  return imports
}

async function decideEveryExample(changed: readonly string[]): Promise<boolean> {
  const { tests } = await loadRepoGlobs()
  const deciding = await expandGlobs(tests.config, { root: getRepoRootDirpath() })
  return deciding.some((file) => {
    return changed.includes(file)
  })
}
