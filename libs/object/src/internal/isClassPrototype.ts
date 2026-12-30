import type { Constructor } from 'type-fest'

/** Whether the object's own `'constructor'` is a function that has it as `'prototype'`. */
export function isClassPrototype(object: object): object is { constructor: Constructor<object> } {
  if (!Object.hasOwn(object, 'constructor')) {
    return false
  }
  const { constructor } = object
  return typeof constructor === 'function' && constructor.prototype === object
}
