/**
 * The values in the order of their ranks, a new array. Equal ranks keep their order; a `NaN` rank, an invalid Date
 * too, comes last.
 */
export function sortByRanks<T>(values: readonly T[], ranks: readonly (number | string | bigint | Date)[]): T[] {
  const comparable = ranks.map((rank) => {
    return rank instanceof Date ? rank.getTime() : rank
  })
  const order = Array.from(values.keys()).sort((a, b) => {
    return compareRanks(comparable[a], comparable[b])
  })
  return order.map((index) => {
    return values[index]
  })
}

function compareRanks(a: number | string | bigint, b: number | string | bigint): number {
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return Number(Number.isNaN(a)) - Number(Number.isNaN(b))
  }
  if (a < b) {
    return -1
  }
  return a > b ? 1 : 0
}
