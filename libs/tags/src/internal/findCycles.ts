/**
 * The cycles of a graph: each group of nodes that reach each other (a strongly connected component, by Tarjan's
 * algorithm) of more than one node, or of one node with an edge to itself. Each group in the order its nodes were
 * given, the groups in the order of their first node.
 *
 * @param edges - For each node, the nodes it has an edge to. A node that is not a key has no edges.
 */
export default function findCycles(edges: ReadonlyMap<string, readonly string[]>): string[][] {
  const order = [...edges.keys()]
  const index = new Map<string, number>()
  const low = new Map<string, number>()
  const stack: string[] = []
  const onStack = new Set<string>()
  const groups: string[][] = []
  const visit = (node: string) => {
    index.set(node, index.size)
    low.set(node, index.get(node)!)
    stack.push(node)
    onStack.add(node)
    for (const next of edges.get(node) ?? []) {
      if (!index.has(next)) {
        visit(next)
        low.set(node, Math.min(low.get(node)!, low.get(next)!))
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node)!, index.get(next)!))
      }
    }
    if (low.get(node) === index.get(node)) {
      const group: string[] = []
      let member: string
      do {
        member = stack.pop()!
        onStack.delete(member)
        group.push(member)
      } while (member !== node)
      if (group.length > 1 || (edges.get(node) ?? []).includes(node)) {
        groups.push(group)
      }
    }
  }
  for (const node of order) {
    if (!index.has(node)) {
      visit(node)
    }
  }
  const position = (node: string) => {
    return order.indexOf(node)
  }
  return groups
    .map((group) => {
      return group.sort((a, b) => {
        return position(a) - position(b)
      })
    })
    .sort((a, b) => {
      return position(a[0]) - position(b[0])
    })
}
