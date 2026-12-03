import type { IFunctionSpyStrategy } from './IFunctionSpyStrategy'
import type { TFunction } from '@bemoje/types/TFunction'

/**
 * Decides whether a call of a function wrapped by functionSpy skips the spy.
 */
export type IgnorePredicate<T, Data> = (
  func: TFunction,
  spy: IFunctionSpyStrategy<T, Data>,
  thisContext?: T
) => boolean
