/**
 * The order `toSorted` gives with no comparator: `undefined` last, the rest by their strings.
 */
export function compareAsStrings(a: unknown, b: unknown): number {
  if (a === undefined || b === undefined) {
    return Number(a === undefined) - Number(b === undefined)
  }
  const textA = String(a)
  const textB = String(b)
  if (textA < textB) {
    return -1
  }
  return textA > textB ? 1 : 0
}
