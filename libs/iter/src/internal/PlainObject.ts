/**
 * An object that is no iterable, no async iterable and no Promise: a forgotten `await` does not compile. Data with a key
 * named `then` is refused with them.
 */
export type PlainObject<T> = T & { [Symbol.iterator]?: never; [Symbol.asyncIterator]?: never; then?: never }
