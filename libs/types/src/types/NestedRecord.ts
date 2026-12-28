/**
 * An object of values and of such objects, to any depth. An array and any other iterable is none, but may be a value.
 * @example
 * const nested: NestedRecord<number> = { a: 1, b: { c: 2 } }
 */
export type NestedRecord<V, K extends PropertyKey = PropertyKey> = {
  [_ in K]?: V | NestedRecord<V, K>
} & { [Symbol.iterator]?: never }
