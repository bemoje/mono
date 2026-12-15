/**
 * What a function wrapped by functionSpy does before it is invoked and before it returns.
 * @see functionSpy
 */
export interface IFunctionSpyStrategy<T, Data> {
  /**
   * Action to perform before the function is invoked.
   * @param thisContext The context in which the function is invoked.
   * @param args The arguments passed to the function. Modify this array to change the arguments passed to the function.
   * @returns Data to be passed to @see onReturn.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onInvoke<Args extends any[]>(thisContext: T, args: Args): Data

  /**
   * Action to perform before the function returns.
   * @param data The data returned by @see onInvoke.
   * @param retval The return value of the function.
   * @returns The value to be returned by the wrapped function.
   */
  onReturn<Ret>(data: Data, retval: Ret): Ret
}
