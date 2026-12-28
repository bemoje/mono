/**
 * Whether a function returns a promise: `boolean` where it may, as for a result of `any`, `unknown` or a union with a
 * promise in it, and `false` for one that never returns. A type cannot tell whether the function is `async`.
 * @example
 * ReturnsPromise<() => Promise<string>> // true
 */

export type ReturnsPromise<T extends (...args: any[]) => unknown> = [ReturnType<T>] extends [never]
  ? false
  : IsPromise<ReturnType<T>>

type IsPromise<T> = T extends Promise<unknown> ? true : Promise<never> extends T ? boolean : false
