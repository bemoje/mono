/**
 * The files that import each file, directly or through other files.
 *
 * @param dependents - What `getImportDependentsGraph` gives.
 * @param files - Only these files, of those that are imported by one. Defaults to all.
 */
export function getImportDependentsGraphRecursive(
  dependents: ReadonlyMap<string, ReadonlySet<string>>,
  files?: readonly string[]
): Map<string, Set<string>> {
  const only = files ? new Set(files) : undefined

  const getFileDependentsRecursive = (file: string): Set<string> => {
    const visited = new Set<string>()
    const stack = [...(dependents.get(file) ?? new Set<string>())]
    while (stack.length > 0) {
      const current = stack.pop()!
      if (!visited.has(current)) {
        visited.add(current)
        const deps = dependents.get(current) ?? new Set<string>()
        stack.push(...deps)
      }
    }
    return visited
  }

  const dependentsRecursive = new Map<string, Set<string>>()
  for (const file of dependents.keys()) {
    if (only && !only.has(file)) {
      continue
    }
    dependentsRecursive.set(file, getFileDependentsRecursive(file))
  }
  return dependentsRecursive
}
