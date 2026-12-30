import type * as example from '../examples/getOrCreate.example'

/**
 * The value of a key of a Map, a WeakMap or an object, or of an index of an array. When it is not there, `create` makes
 * the value and it is stored first. A key whose value is `undefined` is there, a hole of an array is not. Of an object
 * only own properties are read and written, so `'constructor'` and `'__proto__'` are keys as any other. An array grows
 * to an index past its end, with holes before it. Throws a RangeError for an index that no array can have, as `-1`.
 *
 * @see {@link example}
 */
export function getOrCreate<K, V>(map: Map<K, V>, key: NoInfer<K>, create: (key: K) => NoInfer<V>): V
export function getOrCreate<K extends WeakKey, V>(
  map: WeakMap<K, V>,
  key: NoInfer<K>,
  create: (key: K) => NoInfer<V>
): V
export function getOrCreate<T>(array: T[], index: number, create: (index: number) => NoInfer<T>): T
export function getOrCreate<T extends object, K extends keyof T>(
  // no iterable, and no WeakMap: a key that the overload for it refuses is not
  // one of its methods
  object: T & { [Symbol.iterator]?: never; [Symbol.toStringTag]?: never },
  key: K,
  create: (key: K) => T[K]
): T[K]
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the overloads hold the type of the key
export function getOrCreate(collection: object, key: PropertyKey, create: (key: any) => unknown): unknown {
  if (collection instanceof Map || collection instanceof WeakMap) {
    // a WeakMap has the members that are used, and the overloads give it only
    // keys that it takes
    return getOrCreateEntry(collection as Map<unknown, unknown>, key, create)
  }
  if (Array.isArray(collection)) {
    assertArrayIndex(key)
  }
  return getOrCreateProperty(collection, key, create)
}

function getOrCreateEntry(map: Map<unknown, unknown>, key: unknown, create: (key: unknown) => unknown): unknown {
  const existing = map.get(key)
  if (existing !== undefined || map.has(key)) {
    return existing
  }
  const value = create(key)
  map.set(key, value)
  return value
}

// The length of an array is below 2 ** 32: what is written at a higher index is
// a property, not an element.
const MAX_ARRAY_INDEX = 2 ** 32 - 2

function assertArrayIndex(index: PropertyKey): void {
  const isIndex = typeof index === 'number' && Number.isInteger(index) && index >= 0 && index <= MAX_ARRAY_INDEX
  if (!isIndex) {
    throw new RangeError(
      `The index of an array must be a whole number from 0 to ${MAX_ARRAY_INDEX}, got the ${typeof index} ${String(index)}.`
    )
  }
}

function getOrCreateProperty(object: object, key: PropertyKey, create: (key: PropertyKey) => unknown): unknown {
  if (!Object.hasOwn(object, key)) {
    // an assignment would call an inherited setter, as that of `'__proto__'`
    Object.defineProperty(object, key, {
      value: create(key),
      configurable: true,
      enumerable: true,
      writable: true,
    })
  }
  return Reflect.get(object, key)
}
