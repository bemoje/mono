import type { AbstractConstructor } from 'type-fest'
import type { StaticClassKeyof } from './types/StaticClassKeyof'

/**
 * The names of the statics that a class itself declares, not those it inherits. What every class or function has is left
 * out, as `length`, `name` and `prototype`, but a static that the class declares as `length` or `name` is kept.
 */
export function staticClassKeysOf<T extends AbstractConstructor<unknown>>(target: T): StaticClassKeyof<T>[] {
  return Object.getOwnPropertyNames(target).filter((name) => {
    return !isBuiltIn(target, name)
  }) as StaticClassKeyof<T>[]
}

/** `arguments` and `caller` are of a function that is not in strict mode. */
const BUILT_IN_NAMES: ReadonlySet<string> = new Set(['length', 'name', 'arguments', 'caller'])

function isBuiltIn(target: object, name: string): boolean {
  if (name === 'prototype') {
    return true
  }
  const attributes = Object.getOwnPropertyDescriptor(target, name)
  // a field is enumerable, a method writable, and an accessor has no `writable`
  const isAsMade = attributes?.writable === false && !attributes.enumerable
  return isAsMade && BUILT_IN_NAMES.has(name)
}
