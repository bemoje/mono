/**
 * An object that is no iterable, no async iterable, no Promise, no function and no Date: a forgotten `await` does
 * not compile. Data with a key named `'then'` is refused with them. An instance of another class cannot be told by
 * its type.
 */
export type PlainObject<T> = T & {
  [Symbol.iterator]?: never
  [Symbol.asyncIterator]?: never
  then?: never
  /** Of a function. */
  [Symbol.hasInstance]?: never
  /** Of a Date. */
  [Symbol.toPrimitive]?: never
}
