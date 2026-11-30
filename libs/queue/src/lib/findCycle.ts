/**
 * Finds a cycle in a graph: the nodes on it in order, with the first one again at the end (`a, b, a`).
 *
 * @remarks
 * Returns undefined when there is none. Depth-first, from each node in the order given. `edgesOf` gives what a node
 * depends on.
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
