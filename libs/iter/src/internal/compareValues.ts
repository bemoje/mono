/** Compares two values with `<` and `>`: numbers and bigints by value, strings by code unit. */
export function compareValues(a: number | string | bigint, b: number | string | bigint): number {
  if (a < b) {
    return -1
  }
  return a > b ? 1 : 0
}
