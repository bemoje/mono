/**
 * Throws a `RangeError` unless the concurrency is not given or a whole number above zero.
 */
export function assertConcurrency(concurrency: number | undefined): void {
  if (concurrency === undefined || (Number.isInteger(concurrency) && concurrency > 0)) {
    return
  }
  throw new RangeError(`concurrency must be a whole number above 0, got ${concurrency}`)
}
