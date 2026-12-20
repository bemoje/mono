/**
 * Runs the callback for each value.
 */
export function forEachInIterable<T>(iterable: Iterable<T>, callback: (value: T, index: number) => void): void {
  let index = 0
  for (const value of iterable) {
    callback(value, index++)
  }
}
