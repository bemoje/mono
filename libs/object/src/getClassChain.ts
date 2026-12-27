import type { AnyConstructor } from '@bemoje/types/AnyConstructor'

/**
 * Get the class constructor chain for any target (constructor, prototype, or instance).
 * Always returns constructors/classes, never prototype objects.
 * By default excludes the target's own constructor (returns superclasses only).
 * Empty for an object that has no class, such as one without a prototype.
 */
export function getClassChain(
  target: object | AnyConstructor,
  options?: { includeSelf?: boolean }
): AnyConstructor[] {
  const ctor = findClass(target)
  if (!ctor) {
    return []
  }

  const result: AnyConstructor[] = []

  // `Object` ends the chain below, also its own: not listed twice
  if (options?.includeSelf && ctor !== Object) {
    result.push(ctor)
  }

  let current: object | null = ctor
  while ((current = Reflect.getPrototypeOf(current))) {
    if (current === Function.prototype || current === Object.prototype) {
      result.push(Object)
      break
    }
    result.push(current as AnyConstructor)
  }

  return result
}

/** A class is its own; an object's is that of the nearest class prototype: itself or one it inherits from. */
function findClass(target: object): AnyConstructor | undefined {
  if (typeof target === 'function') {
    return target as AnyConstructor
  }
  for (let object: object | null = target; object; object = Object.getPrototypeOf(object)) {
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
