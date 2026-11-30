// From the owner's @bemoje/queue (mono/libs/queue/src/lib/hasCircularDependencies.ts); the cycle is now also named.

/**
 * A cycle in a graph, as the nodes on it in order with the first one again at the end (`a, b, a`), or undefined when
 * there is none. Depth-first, from each node in the order given. `edgesOf` gives what a node depends on.
 */
export function findCycle<Name>(
  nodes: Iterable<Name>,
  edgesOf: (node: Name) => Iterable<Name>
): Name[] | undefined {
  const done = new Set<Name>()
  const path: Name[] = []
  const onPath = new Set<Name>()

  const dfs = (node: Name): Name[] | undefined => {
    if (onPath.has(node)) {
      return [...path.slice(path.indexOf(node)), node]
    }
    if (done.has(node)) {
      return undefined
    }
    onPath.add(node)
    path.push(node)
    for (const next of edgesOf(node)) {
      const found = dfs(next)
      if (found) {
        return found
      }
    }
    path.pop()
    onPath.delete(node)
    done.add(node)
    return undefined
  }

  for (const node of nodes) {
    const found = dfs(node)
    if (found) {
      return found
    }
  }
  return undefined
}

/**
 * Depth-first search (DFS) algorithm to detect circular dependencies in our task definition graph: its dependencies and
 * what it is ordered after.
 */
export function hasCircularDependencies<TaskNames extends string>(taskDefinitions: {
  [K in TaskNames]: { dependencies: readonly TaskNames[]; runsAfterEndOf?: readonly TaskNames[] }
}): boolean {
  const names: TaskNames[] = []
  for (const name in taskDefinitions) {
    names.push(name)
  }
  const edgesOf = (name: TaskNames) => [
    ...taskDefinitions[name].dependencies,
    ...(taskDefinitions[name].runsAfterEndOf ?? []),
  ]
  return findCycle(names, edgesOf) !== undefined
}
