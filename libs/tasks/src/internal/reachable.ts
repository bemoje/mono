/** The names given, and every name reached from them through `edgesOf`, directly or through others. Cycles end. */
export default function reachable(
  starts: Iterable<string>,
  edgesOf: (name: string) => Iterable<string>
): Set<string> {
  const found = new Set<string>()
  const todo = [...starts]
  for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
    if (!found.has(next)) {
      found.add(next)
      todo.push(...edgesOf(next))
    }
  }
  return found
}
