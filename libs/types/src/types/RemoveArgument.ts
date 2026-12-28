import type { ParametersWithout } from './ParametersWithout'

/**
 * A function without the parameters at the given indices, a union in any order. A `this` parameter stays.
 * @example
 * RemoveArgument<(this: Date, a: string, b: number) => void, 0> // (this: Date, b: number) => void
 */
export type RemoveArgument<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends (...args: any[]) => any,
  Index extends number,
> = T extends unknown
  ? unknown extends ThisParameterType<T>
    ? (...args: ParametersWithout<T, Index>) => ReturnType<T>
    : (this: ThisParameterType<T>, ...args: ParametersWithout<T, Index>) => ReturnType<T>
  : never
