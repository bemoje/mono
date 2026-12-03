/** The paths of the first list that every other list has too, each once, in its order. No list: none. */
export function intersectionOf(...lists: Iterable<string>[]): string[] {
  const [first = [], ...others] = lists.map((list) => new Set(list))
  return [...first].filter((path) => others.every((other) => other.has(path)))
}
