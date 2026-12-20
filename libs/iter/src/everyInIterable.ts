import every from 'iter-tools/methods/every'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): boolean {
  // iter-tools hands the index too; its type leaves it out
  return every(predicate as (value: T) => boolean, iterable)
}
