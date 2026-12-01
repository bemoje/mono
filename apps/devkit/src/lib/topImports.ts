import { MultiSet } from 'mnemonist'
import { getAllImports } from '@bemoje/monorepo/getAllImports'
import upath from 'upath'

/**
 * Print the most imported modules across the repo.
 */
export function topImports(n: number = 50, normalize: (line: string) => string = (line) => line) {
  const counters = getAllImports()
    .filter(({ filepath }) => upath.parse(filepath).name !== 'index')
    .filter(({ statement }) => statement.modulePath.type === 'package')
    .flatMap(({ statement }) =>
      statement.splitBySpecifier().map((s) =>
        // Type imports and namespace imports count as the same import as their plain counterpart.
        normalize(
          s.oneliner
            .replace(/^import type /, 'import ')
            .replace('{ type ', '{ ')
            .replace('import * as ', 'import ')
        )
      )
    )
    .filter(Boolean)
    .reduce((acc, line) => acc.add(line), new MultiSet<string>())

  return Array.from(counters.multiplicities())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([code, count]) => ({ count, code }))
}
