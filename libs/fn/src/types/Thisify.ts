import type { Any } from '@bemoje/types/Any'
import type { ArraySlice } from 'type-fest'

/**
 * The type of a function F converted to a method of T by thisify: its first argument becomes the 'this' context.
 */
export type Thisify<T extends object, F extends (target: T, ...args: any[]) => Any> = (
  this: T,
  ...args: ArraySlice<Parameters<F>, 1>
) => ReturnType<F>
