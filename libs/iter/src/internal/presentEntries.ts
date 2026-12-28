/**
 * Each `[index, value]` that the array holds now, in a new array: a later change of the array does not reach it. A hole
 * is skipped, as `Array.prototype.reduce` does.
 */
export function presentEntries<T>(array: readonly T[]): [index: number, value: T][] {
  const entries: [number, T][] = []
  array.forEach((value, index) => {
    entries.push([index, value])
  })
  return entries
}
