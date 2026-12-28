/**
 * Sorts `names` into a topological order: a name never comes before one it waits on (`waitsOn`).
 *
 * @remarks
 * Of the names free to go, the one with the highest priority comes first, then the one that became free first (at the
 * start: the one given first). So with nothing declared the order is the order given, and with one at a time it is the
 * order the queue runs them in: this is the order the queue looks at its tasks in, for a caller that shows a plan
 * before it runs. Names on a cycle cannot be ordered: they come last, as given.
 */
export function topologicalOrder<Name>(
  names: readonly Name[],
  waitsOn: (name: Name) => Iterable<Name>,
  priority: (name: Name) => number = () => {
    return 0
  }
): Name[] {
  const index = new Set(names)
  /** A name with how many of the names it waits on are not placed yet. */
  const entries = names.map((name) => {
    return { name, remainingDependencyCount: 0 }
  })
  const waits = entries.flatMap((entry) => {
    const before = [...new Set(waitsOn(entry.name))].filter((one) => {
      return index.has(one)
    })
    entry.remainingDependencyCount = before.length
    return before.map((dependency) => {
      return { dependency, dependent: entry }
    })
  })
  const waitsByDependency = Map.groupBy(waits, ({ dependency }) => {
    return dependency
  })
  let freed = 0
  const free = entries
    .filter((entry) => {
      return entry.remainingDependencyCount === 0
    })
    .map(({ name }) => {
      return { name, since: freed++ }
    })
  const takeNext = () => {
    return free
      .sort((a, b) => {
        return priority(b.name) - priority(a.name) || a.since - b.since
      })
      .shift()
  }
  const sorted: Name[] = []
  const placed = new Set<Name>()
  for (let next = takeNext(); next !== undefined; next = takeNext()) {
    sorted.push(next.name)
    placed.add(next.name)
    for (const { dependent } of waitsByDependency.get(next.name) ?? []) {
      dependent.remainingDependencyCount--
      if (dependent.remainingDependencyCount === 0) {
        free.push({ name: dependent.name, since: freed++ })
      }
    }
  }
  return [
    ...sorted,
    ...names.filter((name) => {
      return !placed.has(name)
    }),
  ]
}
