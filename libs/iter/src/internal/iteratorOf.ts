/**
 * A native iterator over the values of an iterable. `Iterator.from` alone also takes what is no iterable but has a
 * `'next'` method: an async generator, whose promises never say that they are done, so a loop over it never ends.
 */
export function iteratorOf<T>(iterable: Iterable<T>): IteratorObject<T> {
  return Iterator.from(iterable[Symbol.iterator]())
}
