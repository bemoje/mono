import type { ArraySlice } from 'type-fest'

/**
 * The type of a function F converted to a method of T by thisify: its first argument becomes the 'this' context.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Thisify<T extends object, F extends (target: T, ...args: any[]) => any> = (
  this: T,
  ...args: ArraySlice<Parameters<F>, 1>
) => ReturnType<F>
