/** The paths of a list that none of the others has, each once, in its order. */
export function differenceOf(list: Iterable<string>, ...others: Iterable<string>[]): string[] {
  const left = new Set(others.flatMap((other) => [...other]))
  return [...new Set(list)].filter((path) => !left.has(path))
}
