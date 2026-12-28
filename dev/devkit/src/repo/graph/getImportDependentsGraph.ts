import { getOrCreate } from '@bemoje/object/getOrCreate'

/** The files that import each file directly: the imports of `getImportDependencyGraph`, turned around. */
export function getImportDependentsGraph(
  imports: ReadonlyMap<string, readonly string[]>
): Map<string, Set<string>> {
  const dependents = new Map<string, Set<string>>()
  for (const [file, dependencies] of imports) {
    for (const dependency of dependencies) {
      getOrCreate(dependents, dependency, () => {
        return new Set()
      }).add(file)
    }
  }
  return dependents
}
