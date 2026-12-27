import type { AnyConstructor } from '@bemoje/types/AnyConstructor'

/** The class of a value: that of the nearest class prototype, itself or one it inherits from. */
export function findClass(target: unknown): AnyConstructor | undefined {
  if (target === null || target === undefined) {
    return undefined
  }
  // boxed, as `''`, `0` and `false` have a class too
  for (let object: object | null = new Object(target); object; object = Object.getPrototypeOf(object)) {
    if (isClassPrototype(object)) {
      return object.constructor as AnyConstructor
    }
  }
  return undefined
}

/** Whether the object's own `constructor` is a function that has it as `prototype`. */
function isClassPrototype(object: object): boolean {
  if (!Object.hasOwn(object, 'constructor')) {
    return false
  }
  const { constructor } = object
  return typeof constructor === 'function' && constructor.prototype === object
}
