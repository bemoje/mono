import { isAsyncIterable } from './isAsyncIterable'
import { isIterable } from './isIterable'
import { isPlainObject } from './isPlainObject'

/** What a function was given and does not take, for its message: 'a number'. Of a null and a Promise, also what to do. */
export function wordOf(refused: unknown): string {
  if (refused === null || refused === undefined) {
    return `${refused}: for none, give an empty one`
  }
  if (typeof refused !== 'object' && typeof refused !== 'function') {
    return `a ${typeof refused}`
  }
  if (isIterable(refused)) {
    return 'an iterable'
  }
  if (isAsyncIterable(refused)) {
    return 'an async iterable'
  }
  return isPlainObject(refused) ? 'a plain object' : wordOfInstance(refused)
}

function wordOfInstance(object: object): string {
  if (object instanceof Promise) {
    return 'a Promise: await it first'
  }
  const className: unknown = object.constructor?.name
  const isNamed = typeof className === 'string' && className !== '' && className !== 'Object'
  return isNamed ? `an instance of ${className}` : 'an object with another prototype'
}
