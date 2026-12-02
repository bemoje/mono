import type { Any } from '@bemoje/types/Any'

/**
 * Preserves the name and length of a function or class constructor
 */
export function setNameAndLength<
  S extends ((...args: Any[]) => Any) | (new (...args: Any[]) => Any),
  F extends ((...args: Any[]) => Any) | (new (...args: Any[]) => Any),
>(source: S, target: F, lengthDelta = 0): F {
  return Object.defineProperties(target, {
    name: { configurable: true, value: source.name }, //
    length: { configurable: true, value: source.length + lengthDelta },
  })
}
