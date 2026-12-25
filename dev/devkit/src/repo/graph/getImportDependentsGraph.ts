/** The files that import each file directly: the imports of `getImportDependencyGraph`, turned around. */
export function getImportDependentsGraph(
  imports: ReadonlyMap<string, readonly string[]>
): Map<string, Set<string>> {
  const dependents = new Map<string, Set<string>>()
  for (const [file, dependencies] of imports) {
    for (const dependency of dependencies) {
      const set = dependents.get(dependency) ?? new Set<string>()
      set.add(file)
      dependents.set(dependency, set)
    }
  }
  return dependents
}
