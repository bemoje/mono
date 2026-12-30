import type { RankColumn } from './RankColumn'

/**
 * The values in the order of their ranks, a new array: by the first column, then by the next where that one ranks
 * two values the same. Values that every column ranks the same keep their order. A hole of a sparse array comes
 * last, as `undefined`, as `Array.prototype.toSorted` gives it.
 */
export function sortByRankColumns<T>(values: readonly T[], columns: readonly RankColumn[]): T[] {
  const order = Array.from(values.keys()).sort((a, b) => {
    const isAHere = a in values
    const isBHere = b in values
    return isAHere && isBHere ? compareInColumns(columns, a, b) : Number(isBHere) - Number(isAHere)
  })
  return order.map((index) => {
    return values[index]
  })
}

function compareInColumns(columns: readonly RankColumn[], a: number, b: number): number {
  for (const compare of columns) {
    const order = compare(a, b)
    if (order !== 0) {
      return order
    }
  }
  return 0
}
