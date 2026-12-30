/**
 * What runs around each call of a spied function: before it is invoked and before it returns.
 */
export interface IFunctionSpyStrategy<T, Data> {
  /**
   * Action to perform before the function is invoked.
   * @returns Data that is handed on once the function has returned.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onInvoke<Args extends any[]>(
    thisContext: T,
    /** Modify this array to change the arguments passed to the function. */
    args: Args
  ): Data

  /**
   * Action to perform before the function returns.
   * @returns The value to be returned by the wrapped function.
   */
  onReturn<Ret>(
    /** What was made before the function was invoked. */
    data: Data,
    retval: Ret
  ): Ret
}
