import { forEachInEntries } from './forEachInEntries'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Runs the callback for each own string-keyed property.
 */
export function forEachInObject<T extends object>(
  object: T,
  callback: (value: T[keyof T & string], key: keyof T & string, object: T) => void
): void {
  forEachInEntries(pairsOfObject(object), (value, key) => {
    callback(value, key, object)
  })
}
