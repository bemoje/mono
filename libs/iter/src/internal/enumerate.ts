import { iteratorOf } from './iteratorOf'

/** Each `[index, value]` of the iterable, lazily. */
export function enumerate<T>(iterable: Iterable<T>): IteratorObject<[index: number, value: T], undefined> {
  return iteratorOf(iterable).map((value, index) => {
    return [index, value]
  })
}
