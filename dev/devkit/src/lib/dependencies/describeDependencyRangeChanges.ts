import type { DependencyRange } from './DependencyRange'

/** One line a package that has a new range: `name -> range: workspace (old range), ...`. */
export function describeDependencyRangeChanges(
  before: readonly DependencyRange[],
  after: readonly DependencyRange[]
): string[] {
  const rangeBefore = new Map(
    before.map((dependency) => {
      return [keyOf(dependency), dependency.range]
    })
  )
  const changed = after.filter((dependency) => {
    const old = rangeBefore.get(keyOf(dependency))
    return old !== undefined && old !== dependency.range
  })
  const byPackage = Map.groupBy(changed, ({ name, range }) => {
    return `${name} -> ${range}`
  })
  return [...byPackage].map(([head, dependencies]) => {
    const workspaces = dependencies.map((dependency) => {
      return `${dependency.workspace} (${rangeBefore.get(keyOf(dependency))})`
    })
    return `${head}: ${workspaces.join(', ')}`
  })
}

function keyOf({ workspace, field, name }: DependencyRange): string {
  return `${workspace} ${field} ${name}`
}
