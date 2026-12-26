/** Negative, one past the last and not an integer. */
export function indexesNotThere(length: number): number[] {
  return [-1, length, 0.5, Number.NaN]
}
