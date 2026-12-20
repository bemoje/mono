import forEach from 'iter-tools/methods/for-each'

/**
 * Runs the callback for each value.
 */
export function forEachIterable<T>(iterable: Iterable<T>, callback: (value: T, index: number) => void): void {
  forEach(callback, iterable)
}
