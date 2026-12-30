/**
 * Returns the replacement of a setter of the target, or undefined to leave it as it is.
 */
export type SetterWrapper<T extends object = object> = (
  target: T,
  key: string | symbol,
  setter: Setter
) => Setter | undefined

// any: the type of the value is not known
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Setter = (value: any) => void
