/**
 * Every index the predicate holds for, ascending, in a plain array. A hole is visited as `undefined`, as
 * `Array.prototype.findIndex` does.
 */
export function findIndicesInArray<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): number[] {
  return Array.from(array.keys()).filter((index) => {
    return predicate(array[index], index, array)
  })
}
