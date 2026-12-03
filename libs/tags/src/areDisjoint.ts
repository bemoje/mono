/** Whether no path is in both lists. */
export function areDisjoint(a: Iterable<string>, b: Iterable<string>): boolean {
  const inA = new Set(a)
  return ![...b].some((path) => inA.has(path))
}
