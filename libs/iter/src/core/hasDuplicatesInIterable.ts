/**
 * Whether a value occurs more than once. Reads no further once one does.
 */
export function hasDuplicatesInIterable(iterable: Iterable<unknown>): boolean {
  const seen = new Set<unknown>()
  for (const value of iterable) {
    if (seen.has(value)) {
      return true
    }
    seen.add(value)
  }
  return false
}
