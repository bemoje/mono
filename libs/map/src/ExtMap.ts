import { defineMethod } from '@bemoje/object/defineMethod'
import { entriesArray } from './entriesArray'
import { entriesOf } from '@bemoje/object/entriesOf'
import { filterIterableValues } from '@bemoje/iter/filterIterableValues'
import { isIterable } from 'iter-tools'
import { keysArray } from './keysArray'
import { mapGetOrDefault } from './mapGetOrDefault'
import { mapIterableEntries } from '@bemoje/iter/mapIterableEntries'
import { mapIterableKeys } from '@bemoje/iter/mapIterableKeys'
import { mapIterableValues } from '@bemoje/iter/mapIterableValues'
import { mapLoad } from './mapLoad'
import { mapReverse } from './mapReverse'
import { mapUpdate } from './mapUpdate'
import { reduceIterableValues } from '@bemoje/iter/reduceIterableValues'
import { sort } from './sort'
import { sortByKeys } from './sortByKeys'
import { sortByValues } from './sortByValues'
import { thisify } from '@bemoje/fn/thisify'
import { toMap } from './toMap'
import { toObjectIterable } from '@bemoje/iter/toObjectIterable'
import { transformReturnValue } from '@bemoje/fn/transformReturnValue'
import { valuesArray } from './valuesArray'

// The key under which node's inspect (console.log) looks for a method that says how to show an object. It is the same
// symbol as `inspect.custom` of node's util module, which is not imported, so that this also loads outside node.
const INSPECT: unique symbol = Symbol.for('nodejs.util.inspect.custom')

// The methods that the class defines on its prototype. Merged into the class here, not by augmenting a module: the
// built declaration file has no module of that name to augment.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ExtMap<K = any, V = any> extends Map<K, V> {
  load(entries: Iterable<[K, V]>): this
  sort(compare: (a: [K, V], b: [K, V]) => number): this
  sortByKeys(compare: (a: K, b: K) => number): this
  sortByValues(compare: (a: V, b: V) => number): this
  reverse(): this
  update(key: K, update: (value: V | undefined, key: K, map: this) => V): this
  getOrDefault(key: K, factory: (key: K, map: this) => V): V
  keysArray(): K[]
  valuesArray(): V[]
  entriesArray(): [K, V][]
  toMap(): Map<K, V>
  toObject<K extends string, V>(): Record<K, V>
  toObject<K, V>(): Record<Extract<K, PropertyKey> | string, V>
  reduce<R>(reducer: (accumulator: R, value: V, key: K) => R, initialValue: R): R
  map<NewK, NewV>(mapper: (value: V, key: K) => [NewK, NewV]): ExtMap<NewK, NewV>
  mapKeys<NewK>(mapper: (key: K, value: V) => NewK): ExtMap<NewK, V>
  mapValues<NewV>(mapper: (value: V, key: K) => NewV): ExtMap<K, NewV>
  filter(predicate: (value: V, key: K) => boolean): ExtMap<K, V>
}

/**
 * Minimal Extended Map class focused only on Map-specific utilities. It is a Map: whatever takes a Map takes it.
 *
 * @deprecated Use a plain Map with the functions of this lib, of `@bemoje/iter` and of `@bemoje/object`: they do the
 * same and take any Map. It will be removed in a later major version.
 *
 * @template K - The type of keys in the map
 * @template V - The type of values in the map
 *
 * @example
 * ```typescript
 * import { map as iterMap, filter } from 'iter-tools'
 *
 * const extMap = new ExtMap<string, number>()
 *   .load([['a', 1], ['b', 2], ['c', 3]])
 *   .update('a', v => (v ?? 0) + 10)
 *   .sortByValues((a, b) => a - b)
 *
 * // Use iter-tools for transformations
 * const doubled = new ExtMap<string, number>()
 *   .load(iterMap(([k, v]) => [k, v * 2], extMap))
 *
 * // Use iter-tools for filtering
 * const filtered = new ExtMap<string, number>()
 *   .load(filter(([k, v]) => v > 5, extMap))
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-declaration-merging
export class ExtMap<K = any, V = any> extends Map<K, V> {
  constructor(iterable?: Iterable<readonly [K, V]> | null | undefined)
  constructor(obj?: Record<Extract<K, PropertyKey>, V>)
  constructor(arg?: Record<Extract<K, PropertyKey>, V> | Iterable<readonly [K, V]> | null | undefined) {
    super(isIterable(arg) ? arg : arg ? entriesOf(arg) : undefined)
  }

  /**
   * The name of the class, so that `Object.prototype.toString` gives '[object ExtMap]'.
   */
  get [Symbol.toStringTag](): string {
    return this.constructor.name
  }

  /**
   * Creates a new ExtMap instance from a regular object.
   *
   * @param obj - An object whose key-value pairs will be used to initialize the map
   * @returns A new ExtMap instance containing the entries from the object
   */
  static fromObject<K extends PropertyKey, V>(obj: Record<K, V>): ExtMap<K, V> {
    return new ExtMap(Object.entries(obj)) as ExtMap<K, V>
  }

  /**
   * Creates a new ExtMap instance from an iterable of key-value pairs.
   *
   * @param entries - An iterable of key-value pairs to initialize the map
   * @returns A new ExtMap instance containing the provided entries
   */
  static fromIterable<K, V>(entries: Iterable<readonly [K, V]>): ExtMap<K, V> {
    return new ExtMap(entries)
  }

  /**
   * Creates a shallow copy of the map.
   *
   * @returns A new ExtMap instance with the same entries
   */
  clone(): ExtMap<K, V> {
    return new ExtMap(this)
  }

  /**
   * Converts the map to a JSON-serializable format.
   *
   * @returns Array of key-value pairs suitable for JSON serialization
   */
  toJSON(): [K, V][] {
    return [...this.entries()]
  }

  /**
   * How node's inspect (console.log) shows the map: as the Map of its entries. Node calls it and hands it its own
   * inspect function, so node's util module is not imported here.
   *
   * @param _depth - The depth of inspection
   * @param _options - Options for inspection
   * @param inspect - Node's inspect function
   * @returns A string representation of the map
   */
  [INSPECT](
    _depth: number,
    _options: unknown,
    inspect: (value: unknown, options: { breakLength: number }) => string
  ): string {
    // A plain Map of the entries: given this map, inspect would come back here
    return inspect(new Map(this), { breakLength: 50 })
  }
}

// The mapper of ExtMap.map takes the value first, as the mappers of the other methods do
function mapEntries<K, V, NewK, NewV>(
  map: Iterable<[K, V]>,
  mapper: (value: V, key: K) => [NewK, NewV]
): Iterable<[NewK, NewV]> {
  return mapIterableEntries(map, ([key, value]: [K, V]) => {
    return mapper(value, key)
  })
}

defineMethod(ExtMap.prototype, 'load', thisify(mapLoad))
defineMethod(ExtMap.prototype, 'sort', thisify(sort))
defineMethod(ExtMap.prototype, 'sortByKeys', thisify(sortByKeys))
defineMethod(ExtMap.prototype, 'sortByValues', thisify(sortByValues))
defineMethod(ExtMap.prototype, 'reverse', thisify(mapReverse))
defineMethod(ExtMap.prototype, 'update', thisify(mapUpdate))
defineMethod(ExtMap.prototype, 'getOrDefault', thisify(mapGetOrDefault))
defineMethod(ExtMap.prototype, 'keysArray', thisify(keysArray))
defineMethod(ExtMap.prototype, 'valuesArray', thisify(valuesArray))
defineMethod(ExtMap.prototype, 'entriesArray', thisify(entriesArray))
defineMethod(ExtMap.prototype, 'toObject', thisify(toObjectIterable))
defineMethod(ExtMap.prototype, 'toMap', thisify(toMap))
defineMethod(ExtMap.prototype, 'reduce', thisify(reduceIterableValues))
defineMethod(ExtMap.prototype, 'map', thisify(transformReturnValue(mapEntries, ExtMap.fromIterable)))
defineMethod(ExtMap.prototype, 'mapKeys', thisify(transformReturnValue(mapIterableKeys, ExtMap.fromIterable)))
defineMethod(ExtMap.prototype, 'mapValues', thisify(transformReturnValue(mapIterableValues, ExtMap.fromIterable)))
defineMethod(ExtMap.prototype, 'filter', thisify(transformReturnValue(filterIterableValues, ExtMap.fromIterable)))
