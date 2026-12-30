import { getImportDependentsGraph } from './getImportDependentsGraph'
import { getImportDependentsGraphRecursive } from './getImportDependentsGraphRecursive'

/**
 * The given files and every file that imports one of them, directly or through
 * others, sorted.
 */
export function getFilesDependentOn(
  files: readonly string[],
  /** What each file imports, by its path. */
  imports: ReadonlyMap<string, readonly string[]>
): string[] {
  const dependents = getImportDependentsGraphRecursive(getImportDependentsGraph(imports), files)
  const affected = new Set([
    ...files,
    ...[...dependents.values()].flatMap((set) => {
      return [...set]
    }),
  ])
  return [...affected].sort()
}
