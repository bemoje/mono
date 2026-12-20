import asyncEnumerate from 'iter-tools/methods/async-enumerate'
import { findAsyncIterable } from './findAsyncIterable'

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once
 * it is found.
 */
export async function indexOfAsyncIterable<T>(iterable: AsyncIterable<T>, value: T): Promise<number> {
  const pair = await findAsyncIterable(asyncEnumerate(iterable), ([, candidate]) => {
    return candidate === value
  })
  return pair?.[0] ?? -1
}
