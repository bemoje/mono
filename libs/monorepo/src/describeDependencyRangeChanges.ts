import type { DependencyRange } from './types/DependencyRange'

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
  const byPackage = new Map<string, string[]>()
  for (const dependency of after) {
    const old = rangeBefore.get(keyOf(dependency))
    if (old !== undefined && old !== dependency.range) {
      const head = `${dependency.name} -> ${dependency.range}`
      byPackage.set(head, [...(byPackage.get(head) ?? []), `${dependency.workspace} (${old})`])
    }
  }
  return [...byPackage].map(([head, workspaces]) => {
    return `${head}: ${workspaces.join(', ')}`
  })
}

function keyOf({ workspace, field, name }: DependencyRange): string {
  return `${workspace} ${field} ${name}`
}
