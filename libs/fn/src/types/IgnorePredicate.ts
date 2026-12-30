import type { AnyFunction } from 'type-fest'
import type { IFunctionSpyStrategy } from './IFunctionSpyStrategy'

/**
 * Decides whether a call of a spied function skips the spy.
 */
export type IgnorePredicate<T, Data> = (
  func: AnyFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  thisContext?: T
) => boolean
