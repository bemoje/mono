import { isIterable } from './isIterable'
import { wordOf } from './wordOf'

/** Refuses what is no iterable, for the function `name` that takes any iterable. */
export function assertIterable(name: string, values: unknown): void {
  if (!isIterable(values)) {
    throw new TypeError(`${name} takes an iterable, not ${wordOf(values)}.`)
  }
}
