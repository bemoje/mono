// Part of the queue's folder, which stands alone (it imports nothing outside it): the order the queue looks at its
// nodes in, which the task runner's plan (../plan.ts) uses too, so that the plan's order is the queue's.

/**
 * A topological order of `names`: a name never before one it waits on (`waitsOn`). Of the names free to go, the one
 * with the highest priority comes first, then the one that became free first (at the start: the one given first), as
 * the owner's queue does. So with nothing declared the order is the order given, and with one at a time it is the order
 * the queue runs them in. Names on a cycle cannot be ordered: they come last, as given (the cycle check refuses them
 * first).
 */
export function topologicalOrder<Name>(
  names: readonly Name[],
  waitsOn: (name: Name) => Iterable<Name>,
  priority: (name: Name) => number = () => 0
): Name[] {
  const index = new Set(names)
  const remainingDependencyCounts = new Map<Name, number>()
  const dependents = new Map<Name, Name[]>()
  for (const name of names) {
    const before = [...new Set(waitsOn(name))].filter((one) => index.has(one))
    remainingDependencyCounts.set(name, before.length)
    for (const one of before) {
      dependents.set(one, [...(dependents.get(one) ?? []), name])
    }
  }
  let freed = 0
  const free = names
    .filter((name) => remainingDependencyCounts.get(name) === 0)
    .map((name) => ({ name, since: freed++ }))
  const sorted: Name[] = []
  const placed = new Set<Name>()
  while (free.length) {
    free.sort((a, b) => priority(b.name) - priority(a.name) || a.since - b.since)
    const next = free.shift()
    if (next === undefined) {
      break
    }
    sorted.push(next.name)
    placed.add(next.name)
    for (const dependent of dependents.get(next.name) ?? []) {
      const count = (remainingDependencyCounts.get(dependent) ?? 0) - 1
      remainingDependencyCounts.set(dependent, count)
      if (count === 0) {
        free.push({ name: dependent, since: freed++ })
      }
    }
  }
  return [...sorted, ...names.filter((name) => !placed.has(name))]
}
