import type { TestSelectionOptions } from '../types/TestSelectionOptions'
import { getDependencyGraphFull } from '../getDependencyGraphFull'
import { getImportDependencyGraph } from '../getImportDependencyGraph'
import { getTestsDependentOnFiles } from '../getTestsDependentOnFiles'

/** `getTestsDependentOnFiles` of the imports given, or else of those of the repo at `root`. */
export async function getTestsDependentOnFilesOfRepo(
  files: readonly string[],
  options: TestSelectionOptions & { root: string }
): Promise<string[]> {
  const imports = options.imports ?? getImportDependencyGraph(await getDependencyGraphFull(options.root))
  return getTestsDependentOnFiles(files, imports)
}
