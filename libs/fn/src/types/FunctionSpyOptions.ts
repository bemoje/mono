import type { IgnorePredicate } from './IgnorePredicate'

/**
 * What changes how a function is spied on.
 */
export interface FunctionSpyOptions<T, Data> {
  /**
   * Whether the function is async.
   * If provided, execution is a bit faster.
   */
  async?: boolean

  /**
   * Predicate function that determines whether to skip the spy's actions for a given function call.
   */
  ignore?: IgnorePredicate<T, Data>
}
