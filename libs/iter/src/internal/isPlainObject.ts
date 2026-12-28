import { isAsyncIterable } from './isAsyncIterable'
import { isIterable } from './isIterable'

/** Whether the prototype is `Object.prototype` or `null`, and the object cannot be iterated. */
export function isPlainObject(value: unknown): value is object {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const prototype: unknown = Object.getPrototypeOf(value)
  const isPlain = prototype === Object.prototype || prototype === null
  return isPlain && !isIterable(value) && !isAsyncIterable(value)
}
