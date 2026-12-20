import asyncEnumerate from 'iter-tools/methods/async-enumerate'
import { findInAsyncIterable } from './findInAsyncIterable'

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once
 * it is found.
 */
export async function indexOfAsyncIterable<T>(iterable: AsyncIterable<T>, value: T): Promise<number> {
  const pair = await findInAsyncIterable(asyncEnumerate(iterable), ([, candidate]) => {
    return candidate === value
  })
  return pair?.[0] ?? -1
}
