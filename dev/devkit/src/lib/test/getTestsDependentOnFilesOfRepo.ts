import type { TestSelectionOptions } from './TestSelectionOptions'
import { getDependencyGraphFull } from '../../repo/graph/getDependencyGraphFull'
import { getImportDependencyGraph } from '../../repo/graph/getImportDependencyGraph'
import { getTestsDependentOnFiles } from './getTestsDependentOnFiles'

/** The tests that depend on the files, by the imports given, or else by those of the repo. */
export async function getTestsDependentOnFilesOfRepo(
  files: readonly string[],
  options: TestSelectionOptions
): Promise<string[]> {
  const imports = options.imports ?? getImportDependencyGraph(await getDependencyGraphFull())
  return getTestsDependentOnFiles(files, imports)
}
