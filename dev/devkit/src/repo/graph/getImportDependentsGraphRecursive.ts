/**
 * The files that import each file, directly or through other files.
 */
export function getImportDependentsGraphRecursive(
  /** The files that import each file directly. */
  dependents: ReadonlyMap<string, ReadonlySet<string>>,
  /** Only these files, of those that are imported by one. Defaults to all. */
  files?: readonly string[]
): Map<string, Set<string>> {
  const only = files ? new Set(files) : undefined

  const getFileDependentsRecursive = (direct: ReadonlySet<string>): Set<string> => {
    const visited = new Set<string>()
    const stack = [...direct]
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
  for (const [file, direct] of dependents) {
    if (only && !only.has(file)) {
      continue
    }
    dependentsRecursive.set(file, getFileDependentsRecursive(direct))
  }
  return dependentsRecursive
}
