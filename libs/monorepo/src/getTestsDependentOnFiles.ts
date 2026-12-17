import { getImportDependentsGraph } from './getImportDependentsGraph'
import { getImportDependentsGraphRecursive } from './getImportDependentsGraphRecursive'
import { isTestFile } from './isTestFile'

/**
 * The tests to run for the given files, sorted: each of them that is a test, and every test that imports one of them,
 * directly or through other files.
 *
 * @param imports - What `getImportDependencyGraph` gives.
 */
export function getTestsDependentOnFiles(
  files: readonly string[],
  imports: ReadonlyMap<string, readonly string[]>
): string[] {
  const dependents = getImportDependentsGraphRecursive(getImportDependentsGraph(imports), files)
  const affected = new Set([
    ...files,
    ...[...dependents.values()].flatMap((set) => {
      return [...set]
    }),
  ])
  return [...affected].filter(isTestFile).sort()
}
