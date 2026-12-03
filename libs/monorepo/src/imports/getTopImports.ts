import type { FileImport } from './getFileImports'
import upath from 'upath'

/**
 * The import statements of packages that the given imports hold most often, each counted once for every name it
 * imports, most often first. Index files are left out, and a type import or a namespace import counts as the plain
 * import of the same name.
 *
 * @param imports - E.g. `getAllImports()`.
 * @param n - How many to give.
 * @param normalize - Rewrites each statement before it is counted. A statement that it makes empty is not counted.
 */
export function getTopImports(
  imports: FileImport[],
  n: number = 50,
  normalize: (line: string) => string = (line) => line
): { count: number; code: string }[] {
  const counts = new Map<string, number>()
  for (const { filepath, statement } of imports) {
    if (upath.parse(filepath).name === 'index' || statement.modulePath.type !== 'package') {
      continue
    }
    for (const { oneliner } of statement.splitBySpecifier()) {
      const line = normalize(
        oneliner
          .replace(/^import type /, 'import ')
          .replace('{ type ', '{ ')
          .replace('import * as ', 'import ')
      )
      if (line) {
        counts.set(line, (counts.get(line) ?? 0) + 1)
      }
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([code, count]) => {
      return { count, code }
    })
}
