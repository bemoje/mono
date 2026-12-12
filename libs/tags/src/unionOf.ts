/** Every path of any of the lists, each once, in the order first found. */
export function unionOf(...lists: Iterable<string>[]): string[] {
  return [
    ...new Set(
      lists.flatMap((list) => {
        return [...list]
      })
    ),
  ]
}
