import type { TestSelectionOptions } from '../types/TestSelectionOptions'
import { getDependencyGraphFull } from '../getDependencyGraphFull'
import { getImportDependencyGraph } from '../getImportDependencyGraph'
import { getTestsDependentOnFiles } from '../getTestsDependentOnFiles'

/** `getTestsDependentOnFiles` of the imports given, or else of those of the repo. */
export async function getTestsDependentOnFilesOfRepo(
  files: readonly string[],
  options: TestSelectionOptions
): Promise<string[]> {
  const imports = options.imports ?? getImportDependencyGraph(await getDependencyGraphFull())
  return getTestsDependentOnFiles(files, imports)
}
