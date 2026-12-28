/** Compares as the comparator does, which gets no `undefined`: it comes last, as the native sort puts it. */
export function compareUndefinedLast<T>(
  a: T | undefined,
  b: T | undefined,
  compare: (a: T, b: T) => number
): number {
  return a === undefined || b === undefined ? Number(a === undefined) - Number(b === undefined) : compare(a, b)
}
