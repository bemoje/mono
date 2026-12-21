/**
 * Every index the predicate holds for, ascending. A hole of a sparse array is skipped, as `Array.prototype.filter` does.
 */
export function findIndicesInArray<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): number[] {
  return array.flatMap((value, index) => {
    return predicate(value, index, array) ? [index] : []
  })
}
