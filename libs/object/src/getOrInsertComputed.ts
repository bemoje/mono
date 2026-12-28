/**
 * The value of a key of a Map, a WeakMap or an object. When the key is not there, `create` makes the value and it is
 * stored first. A key whose value is `undefined` is there. Of an object only own properties are read and written, so
 * `'constructor'` and `'__proto__'` are keys as any other.
 * @example
 * getOrInsertComputed(namesByTeam, team, () => []).push(name)
 */
export function getOrInsertComputed<K, V>(map: Map<K, V>, key: NoInfer<K>, create: (key: K) => NoInfer<V>): V
export function getOrInsertComputed<K extends WeakKey, V>(
  map: WeakMap<K, V>,
  key: NoInfer<K>,
  create: (key: K) => NoInfer<V>
): V
export function getOrInsertComputed<T extends object, K extends keyof T>(
  object: T & { [Symbol.iterator]?: never },
  key: K,
  create: (key: K) => T[K]
): T[K]
export function getOrInsertComputed(
  collection: object,
  key: PropertyKey,
  create: (key: unknown) => unknown
): unknown {
  return collection instanceof Map || collection instanceof WeakMap
    ? // a WeakMap has the members that are used, and the overloads give it only keys that it takes
      getOrInsertEntry(collection as Map<unknown, unknown>, key, create)
    : getOrInsertProperty(collection, key, create)
}

function getOrInsertEntry(map: Map<unknown, unknown>, key: unknown, create: (key: unknown) => unknown): unknown {
  const existing = map.get(key)
  if (existing !== undefined || map.has(key)) {
    return existing
  }
  const value = create(key)
  map.set(key, value)
  return value
}

function getOrInsertProperty(object: object, key: PropertyKey, create: (key: PropertyKey) => unknown): unknown {
  if (!Object.hasOwn(object, key)) {
    // an assignment would call an inherited setter, as that of `__proto__`
    Object.defineProperty(object, key, {
      value: create(key),
      configurable: true,
      enumerable: true,
      writable: true,
    })
  }
  return Reflect.get(object, key)
}
