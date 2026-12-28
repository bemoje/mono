import { iteratorOf } from '../internal/iteratorOf'

/**
 * Runs the callback for each value.
 */
export function forEachInIterable<T>(iterable: Iterable<T>, callback: (value: T, index: number) => void): void {
  iteratorOf(iterable).forEach(callback)
}
