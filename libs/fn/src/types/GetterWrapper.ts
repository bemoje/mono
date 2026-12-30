/**
 * Returns the replacement of a getter of the target, or undefined to leave it as it is.
 */
export type GetterWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  getter: () => unknown
) => (() => unknown) | undefined
