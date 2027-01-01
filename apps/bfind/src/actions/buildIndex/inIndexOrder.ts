/**
 * The paths in the order of the index, the same for the same paths however they were found: those higher up first, the
 * files of a directory together, and directories and files by name in any case.
 */
export function inIndexOrder(fspaths: readonly string[]): string[] {
  const pathsIn = new Map<string, string[]>()
  for (const fspath of fspaths) {
    const dirpath = fspath.slice(0, fspath.lastIndexOf('/'))
    const paths = pathsIn.get(dirpath)
    if (paths) {
      paths.push(fspath)
    } else {
      pathsIn.set(dirpath, [fspath])
    }
  }
  return [...pathsIn.keys()]
    .map(placeOf)
    .sort((a, b) => {
      return a.depth - b.depth || compare(a.key, b.key) || compare(a.dirpath, b.dirpath)
    })
    .flatMap(({ dirpath }) => {
      return pathsIn.get(dirpath)!.sort(compareInAnyCase)
    })
}

// A separator before any character of a name: `a/x` before `a-b/x`
function placeOf(dirpath: string): { dirpath: string; depth: number; key: string } {
  const names = dirpath.split('/')
  return { dirpath, depth: names.length, key: names.join('\0').toUpperCase() }
}

// In upper case, as NTFS orders names
function compareInAnyCase(a: string, b: string): number {
  return compare(a.toUpperCase(), b.toUpperCase()) || compare(a, b)
}

function compare(a: string, b: string): number {
  if (a === b) {
    return 0
  }
  return a < b ? -1 : 1
}
