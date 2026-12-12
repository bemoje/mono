/** Whether every path of the first list is in the second. An empty list is in every list. */
export function isSubsetOf(list: Iterable<string>, of: Iterable<string>): boolean {
  const all = new Set(of)
  return [...list].every((path) => {
    return all.has(path)
  })
}
